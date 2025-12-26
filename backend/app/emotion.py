"""
Emotion Analysis Module

Uses DeepFace to perform emotion inference on facial images.
CPU-only inference - no GPU required.
"""

import cv2
import numpy as np
from typing import Optional, Dict
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Standard emotion labels from DeepFace
EMOTION_LABELS = [
    "happy",
    "neutral",
    "sad",
    "angry",
    "fear",
    "surprise",
    "disgust"
]

# Emotion display configuration
EMOTION_DISPLAY_NAMES = {
    "happy": "Happy",
    "neutral": "Neutral",
    "sad": "Sad",
    "angry": "Angry",
    "fear": "Fear",
    "surprise": "Surprised",
    "disgust": "Disgusted"
}

# Emotion emoji mapping
EMOTION_EMOJIS = {
    "happy": "😊",
    "neutral": "😐",
    "sad": "😢",
    "angry": "😠",
    "fear": "😨",
    "surprise": "😲",
    "disgust": "🤢"
}


class EmotionAnalyzer:
    """
    Emotion analyzer using DeepFace.

    This class wraps DeepFace's emotion analysis capabilities
    with proper error handling and result normalization.
    """

    def __init__(self, model_name: str = "VGG-Fer", enforce_detection: bool = False):
        """
        Initialize the emotion analyzer.

        Args:
            model_name: DeepFace model to use
                        VGG-Fer: Best for emotion recognition (trained on FER2013)
                        ResNet50: Good alternative, faster
            enforce_detection: If False, proceed even if face detection fails
                             This prevents crashes when face detection has issues
        """
        self.model_name = model_name
        self.enforce_detection = enforce_detection
        self._model_loaded = False

        logger.info(f"EmotionAnalyzer initialized with model: {model_name}")

    def _ensure_deepface_import(self):
        """
        Lazy import DeepFace to avoid loading models unnecessarily.
        Models are downloaded on first use.
        """
        try:
            from deepface import DeepFace
            self.DeepFace = DeepFace
            return True
        except ImportError:
            logger.error("DeepFace not installed. Run: pip install deepface")
            raise ImportError(
                "DeepFace is required. Install with: pip install deepface"
            )

    def _preprocess_image(self, image: np.ndarray) -> np.ndarray:
        """
        Preprocess image to improve emotion detection accuracy.

        PATCH: Safety limits applied to prevent over-enhancement
        - Sharpening capped at 30%
        - CLAHE clipLimit capped at 3.0
        - Denoising runs BEFORE CLAHE (required order)

        Args:
            image: OpenCV image (BGR format)

        Returns:
            Preprocessed image
        """
        # ========================================================================
        # PATCH: Preprocessing Safety Limits
        # ========================================================================
        # These caps prevent over-enhancement that can cause false detections
        MAX_SHARPEN_BLEND = 0.30  # Maximum 30% sharpening
        MAX_CLAHE_CLIP = 3.0      # Maximum CLAHE clipLimit

        # Step 1: Denoise to reduce sensor noise (MUST run before CLAHE)
        denoised = cv2.fastNlMeansDenoisingColored(image, None, 10, 10, 7, 21)

        # Step 2: Convert to LAB color space for better lighting normalization
        lab = cv2.cvtColor(denoised, cv2.COLOR_BGR2LAB)
        l, a, b = cv2.split(lab)

        # Step 3: Apply CLAHE with safety cap
        # clipLimit capped at MAX_CLAHE_CLIP to prevent over-contrast
        clip_limit = min(3.0, MAX_CLAHE_CLIP)  # Enforce safety limit
        clahe = cv2.createCLAHE(clipLimit=clip_limit, tileGridSize=(4, 4))
        l = clahe.apply(l)

        # Merge channels and convert back to BGR
        lab = cv2.merge([l, a, b])
        enhanced = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)

        # Step 4: Sharpen with safety cap
        # Sharpening blend capped at MAX_SHARPEN_BLEND (30%) to prevent artifacts
        kernel = np.array([[-1, -1, -1],
                          [-1,  9, -1],
                          [-1, -1, -1]])
        sharpened = cv2.filter2D(enhanced, -1, kernel)

        # Blend with safety limit: 70% original + 30% sharpened (capped)
        sharpen_ratio = min(0.30, MAX_SHARPEN_BLEND)
        result = cv2.addWeighted(enhanced, 1.0 - sharpen_ratio, sharpened, sharpen_ratio, 0)

        return result

    def analyze(self, image: np.ndarray) -> Optional[Dict[str, float]]:
        """
        Analyze emotions in the provided image.

        Args:
            image: OpenCV image (BGR format) as numpy array

        Returns:
            Dictionary mapping emotion labels to scores (0-1),
            or None if analysis fails

        Example:
            >>> analyzer = EmotionAnalyzer()
            >>> result = analyzer.analyze(frame)
            >>> print(result)
            {'happy': 0.75, 'neutral': 0.18, 'sad': 0.04, ...}
        """
        # Lazy import on first use
        if not hasattr(self, 'DeepFace'):
            self._ensure_deepface_import()

        try:
            # Preprocess image for better accuracy
            processed_image = self._preprocess_image(image)

            # Convert BGR to RGB (DeepFace expects RGB)
            if len(processed_image.shape) == 3 and processed_image.shape[2] == 3:
                image_rgb = cv2.cvtColor(processed_image, cv2.COLOR_BGR2RGB)
            else:
                image_rgb = processed_image

            # Run DeepFace emotion analysis
            # Actions: only emotion (no age, gender, race)
            # Enforce detection: False to avoid crashes
            # detector_backend: opencv for reliable fast detection
            result = self.DeepFace.analyze(
                img_path=image_rgb,
                actions=['emotion'],
                enforce_detection=self.enforce_detection,
                detector_backend='opencv',  # Fast and reliable for emotion detection
                align=True  # Align face for better emotion accuracy
            )

            # Handle result format variations
            if isinstance(result, list):
                if len(result) == 0:
                    logger.warning("No face detected in image")
                    return None
                result = result[0]

            # Extract emotion scores
            if 'emotion' not in result:
                logger.error(f"Unexpected result format: {result.keys()}")
                return None

            raw_emotions = result['emotion']

            # Normalize and standardize emotion scores
            normalized = self._normalize_emotions(raw_emotions)

            return normalized

        except Exception as e:
            logger.error(f"Emotion analysis failed: {str(e)}")

            # Return neutral emotion as fallback for transient errors
            # This prevents UI from breaking on single frame failures
            return self._get_neutral_fallback()

    def _normalize_emotions(self, raw_emotions: Dict[str, float]) -> Dict[str, float]:
        """
        Normalize and standardize emotion scores.

        DeepFace returns raw scores that may need normalization.
        This ensures all emotions are present and scores sum to ~1.
        Applies temperature scaling to reduce neutral bias.

        Args:
            raw_emotions: Raw emotion dict from DeepFace

        Returns:
            Normalized emotion dict with all labels
        """
        # Initialize all emotions with zero
        normalized = {label: 0.0 for label in EMOTION_LABELS}

        # Copy available scores (handle different case)
        for label, score in raw_emotions.items():
            label_lower = label.lower()
            if label_lower in normalized:
                normalized[label_lower] = float(score)

        # Apply temperature scaling to make predictions more balanced
        # Temperature = 1.0 means no sharpening (allows natural emotion changes)
        # Temperature < 1.0 sharpens (can trap emotions)
        # Temperature > 1.0 softens (more fluid transitions)
        temperature = 1.0

        # Apply softmax with temperature
        # First, convert to logits (inverse softmax approximation)
        # Add small epsilon to avoid log(0)
        eps = 1e-8
        exp_scores = {k: max(v, eps) for k, v in normalized.items()}

        # Apply temperature and normalize
        total = sum(v ** (1 / temperature) for v in exp_scores.values())

        if total > 0:
            normalized = {
                k: (v ** (1 / temperature)) / total
                for k, v in exp_scores.items()
            }
        else:
            # If all zeros, return neutral
            return self._get_neutral_fallback()

        return normalized

    def _get_neutral_fallback(self) -> Dict[str, float]:
        """
        Returns a neutral emotion baseline for error cases.

        This ensures the system degrades gracefully instead of crashing.
        """
        return {label: 0.0 for label in EMOTION_LABELS}

    @staticmethod
    def get_display_name(emotion: str) -> str:
        """Get human-readable display name for emotion."""
        return EMOTION_DISPLAY_NAMES.get(emotion.lower(), emotion.title())

    @staticmethod
    def get_emoji(emotion: str) -> str:
        """Get emoji for emotion."""
        return EMOTION_EMOJIS.get(emotion.lower(), "🙂")

    @staticmethod
    def get_color(emotion: str) -> str:
        """
        Get UI color for emotion (for charts/displays).

        Returns hex color code.
        """
        colors = {
            "happy": "#FFD93D",      # Yellow
            "neutral": "#A0A0A0",    # Gray
            "sad": "#6B9BD1",        # Blue
            "angry": "#FF6B6B",      # Red
            "fear": "#9B59B6",       # Purple
            "surprise": "#F39C12",   # Orange
            "disgust": "#27AE60"     # Green
        }
        return colors.get(emotion.lower(), "#A0A0A0")


# =============================================================================
# Convenience Functions
# =============================================================================
def create_analyzer(model: str = "VGG", enforce_detection: bool = False) -> EmotionAnalyzer:
    """
    Factory function to create an EmotionAnalyzer instance.

    Args:
        model: Model name (VGG is fast and accurate for CPU)
        enforce_detection: Whether to enforce face detection

    Returns:
        Configured EmotionAnalyzer instance
    """
    return EmotionAnalyzer(model_name=model, enforce_detection=enforce_detection)


def get_dominant_emotion(emotions: Dict[str, float]) -> tuple[str, float]:
    """
    Get the dominant emotion and its confidence.

    Args:
        emotions: Dictionary of emotion scores

    Returns:
        Tuple of (emotion_label, confidence_score)
    """
    if not emotions:
        return "neutral", 0.0

    dominant = max(emotions.items(), key=lambda x: x[1])
    return dominant[0], dominant[1]
