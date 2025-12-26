"""
FastAPI Backend for FaceAnalyzer

Privacy-first emotion estimation from facial expressions.
No video storage, no biometric identification, in-memory session data only.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, Dict
import base64
import numpy as np
import cv2
from datetime import datetime

from emotion import EmotionAnalyzer
from smoothing import TemporalSmoother

# =============================================================================
# Configuration
# =============================================================================
CORS_ORIGINS = [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3000",
]

# =============================================================================
# Data Models
# =============================================================================
class EmotionRequest(BaseModel):
    """Request payload for emotion analysis."""
    image: str = Field(
        ...,
        description="Base64-encoded JPEG image (without data:image/jpeg;base64, prefix)",
        min_length=1
    )
    session_id: str = Field(
        ...,
        description="Unique session identifier for temporal smoothing",
        min_length=1
    )
    timestamp: int = Field(
        ...,
        description="Unix timestamp in milliseconds",
        gt=0
    )


class EmotionScores(BaseModel):
    """Individual emotion scores."""
    happy: float = 0.0
    neutral: float = 0.0
    sad: float = 0.0
    angry: float = 0.0
    fear: float = 0.0
    surprise: float = 0.0
    disgust: float = 0.0


class EmotionResponse(BaseModel):
    """Response payload with emotion estimation results."""
    emotion: str = Field(..., description="Dominant emotion label")
    confidence: float = Field(..., description="Confidence score (0-1)", ge=0, le=1)
    all_emotions: EmotionScores = Field(..., description="All emotion scores")
    session_id: str = Field(..., description="Session identifier")
    timestamp: int = Field(..., description="Request timestamp")
    processing_time_ms: Optional[int] = Field(None, description="Server processing time")


class HealthResponse(BaseModel):
    """Health check response."""
    status: str
    version: str
    timestamp: str


# =============================================================================
# Lifespan Management
# =============================================================================
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage application lifespan events."""
    # Startup
    print("🚀 FaceAnalyzer API starting up...")
    print("📊 Loading DeepFace models (first request will trigger download)...")
    yield
    # Shutdown
    print("👋 FaceAnalyzer API shutting down...")


# =============================================================================
# FastAPI Application
# =============================================================================
app = FastAPI(
    title="FaceAnalyzer API",
    description="Emotion estimation from facial expressions using DeepFace",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# CORS middleware for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["POST", "GET", "OPTIONS"],
    allow_headers=["*"],
)

# Initialize analyzers (singleton pattern)
emotion_analyzer = EmotionAnalyzer()
# PATCH: Increase window to 5 to reduce flickering and false spikes
# Sad/fear bias requires more stable averaging
temporal_smoother = TemporalSmoother(window_size=5)


# =============================================================================
# Helper Functions
# =============================================================================
def decode_base64_image(base64_string: str) -> np.ndarray:
    """
    Decode a base64-encoded JPEG image to OpenCV format.

    Args:
        base64_string: Base64 string (without data URL prefix)

    Returns:
        OpenCV image as numpy array (BGR format)

    Raises:
        HTTPException: If decoding fails
    """
    try:
        # Remove data URL prefix if present
        if "," in base64_string:
            base64_string = base64_string.split(",", 1)[1]

        # Decode base64
        image_bytes = base64.b64decode(base64_string)

        # Convert to numpy array and decode as JPEG
        nparr = np.frombuffer(image_bytes, np.uint8)
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if image is None:
            raise ValueError("Failed to decode image - invalid JPEG data")

        return image

    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid image data: {str(e)}"
        )


def validate_image_quality(image: np.ndarray) -> bool:
    """
    Basic image quality validation.

    Args:
        image: OpenCV image

    Returns:
        True if image passes validation
    """
    height, width = image.shape[:2]

    # Minimum resolution check (should be at least 100x100)
    if height < 100 or width < 100:
        return False

    # Check if image is too dark (average brightness)
    avg_brightness = cv2.mean(image)[0]
    if avg_brightness < 10:
        return False

    # Check if image is blown out (too bright)
    if avg_brightness > 250:
        return False

    return True


# =============================================================================
# API Endpoints
# =============================================================================
@app.get("/health", response_model=HealthResponse, tags=["System"])
async def health_check():
    """
    Health check endpoint to verify API is running.
    """
    return HealthResponse(
        status="healthy",
        version="1.0.0",
        timestamp=datetime.utcnow().isoformat()
    )


@app.post("/analyze-emotion", response_model=EmotionResponse, tags=["Emotion"])
async def analyze_emotion(request: EmotionRequest) -> EmotionResponse:
    """
    Analyze emotion from a base64-encoded image frame.

    This endpoint:
    1. Decodes the base64 image
    2. Validates image quality
    3. Runs emotion inference using DeepFace
    4. Applies temporal smoothing
    5. Returns smoothed emotion results

    Privacy note: Images are NOT stored. Session data exists in memory only.
    """
    start_time = datetime.now()

    try:
        # Step 1: Decode image
        image = decode_base64_image(request.image)

        # Step 2: Validate image quality
        if not validate_image_quality(image):
            raise HTTPException(
                status_code=400,
                detail="Image quality too low for analysis. Please ensure adequate lighting."
            )

        # Step 3: Run emotion inference
        raw_emotions = emotion_analyzer.analyze(image)

        if raw_emotions is None:
            raise HTTPException(
                status_code=422,
                detail="No face detected in image. Please ensure your face is visible."
            )

        # ========================================================================
        # PATCH: Confidence Threshold & Bias Correction
        # ========================================================================
        # PATCH #1: Raise minimum confidence to 0.55 (was 0.35)
        # Ignores low-confidence frames that cause false sad/fear predictions
        MIN_CONFIDENCE = 0.55

        smoothed_emotions, dominant_emotion, confidence = temporal_smoother.smooth(
            session_id=request.session_id,
            emotions=raw_emotions,
            timestamp=request.timestamp,
            min_confidence=MIN_CONFIDENCE
        )

        # If confidence is too low, skip this update
        if smoothed_emotions is None:
            raise HTTPException(
                status_code=202,  # Accepted but not processed
                detail="Low confidence - frame skipped for accuracy"
            )

        # ========================================================================
        # PATCH #2: Neutral Bias Correction (PRODUCT-SAFETY)
        # ========================================================================
        # FER-based models often classify neutral faces as sad/fear
        # EXCEPTION: Happy and Anger are strong emotions - allow them through
        # Happy/Anger should be detected even at lower confidence (>= 0.50)
        # Other emotions need higher confidence (>= 0.60) to avoid false sad/fear
        NEUTRAL_BIAS_THRESHOLD = 0.60
        STRONG_EMOTION_THRESHOLD = 0.50  # Lower threshold for happy/anger

        # Check if it's a strong emotion (happy/angry)
        is_strong_emotion = dominant_emotion in ["happy", "angry"]

        if confidence < NEUTRAL_BIAS_THRESHOLD and not is_strong_emotion:
            # Not confident enough AND not a strong emotion -> force neutral
            dominant_emotion = "neutral"
            smoothed_emotions = {k: v * 0.3 for k, v in smoothed_emotions.items()}
            smoothed_emotions["neutral"] = 0.7
            confidence = 0.7
        elif is_strong_emotion and confidence < STRONG_EMOTION_THRESHOLD:
            # Strong emotion but below even the lower threshold -> force neutral
            dominant_emotion = "neutral"
            smoothed_emotions = {k: v * 0.3 for k, v in smoothed_emotions.items()}
            smoothed_emotions["neutral"] = 0.7
            confidence = 0.7

        # ========================================================================
        # PATCH #3: Sad/Fear Suppression Rule
        # ========================================================================
        # Sad and fear should appear ONLY when clearly dominant (confidence >= 0.65)
        # This prevents these emotions from dominating neutral/positive expressions
        # Happy and Anger are NOT affected by this rule
        SAD_FEAR_CONFIDENCE_THRESHOLD = 0.65
        if dominant_emotion in ["sad", "fear"] and confidence < SAD_FEAR_CONFIDENCE_THRESHOLD:
            # Force to neutral - sad/fear not expressed clearly enough
            dominant_emotion = "neutral"
            smoothed_emotions = {k: v * 0.3 for k, v in smoothed_emotions.items()}
            smoothed_emotions["neutral"] = 0.7
            confidence = 0.7

        # ========================================================================
        # END PATCH: Bias Correction Complete
        # ========================================================================

        # Step 5: Calculate processing time
        processing_time = int((datetime.now() - start_time).total_seconds() * 1000)

        # Step 6: Return response (API contract unchanged)
        return EmotionResponse(
            emotion=dominant_emotion,
            confidence=confidence,
            all_emotions=EmotionScores(**smoothed_emotions),
            session_id=request.session_id,
            timestamp=request.timestamp,
            processing_time_ms=processing_time
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Internal server error during emotion analysis: {str(e)}"
        )


@app.post("/clear-session", tags=["Session"])
async def clear_session(session_id: str):
    """
    Clear temporal smoothing data for a session.

    Call this when a user ends their session to free memory.
    """
    temporal_smoother.clear_session(session_id)
    return {"status": "cleared", "session_id": session_id}


# =============================================================================
# Development Server Entry Point
# =============================================================================
if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        access_log=True
    )
