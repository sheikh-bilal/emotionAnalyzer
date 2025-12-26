# FaceAnalyzer Backend

FastAPI service for emotion estimation from facial expressions.

Supports both real-time webcam analysis (via temporal smoothing) and static image upload with detailed emotion breakdown.

## Features

- **Dual Mode Support**: Live feed with temporal smoothing OR instant image analysis
- **Privacy-First**: No image storage, in-memory session data only
- **CPU-Only**: Runs on standard VPS without GPU requirements
- **VGG-Fer Model**: Specialized emotion recognition model trained on FER2013
- **Enhanced Preprocessing**: Denoising, CLAHE, sharpening for better accuracy
- **Confidence Thresholding**: Reduces false predictions with per-emotion thresholds
- **Temporal Smoothing**: 5-frame rolling window for stable live predictions
- **Production-Ready**: FastAPI with proper error handling and CORS

## Architecture

```
Frontend (Next.js)
    |
    +---> Live Feed: Frame @ 1fps ---> /analyze-emotion
    |
    +---> Upload Image: File ------> /analyze-emotion
                                         |
                                         v
                                  FastAPI Backend
                                         |
          +----------------------------+----------------------------+
          |                            |                            |
          v                            v                            v
    ┌──────────────┐           ┌───────────────┐         ┌─────────────┐
    │   Decode     │           │  Preprocess    │         │   Emotion   │
    │   Image      │           │  (Enhance)     │         │  Inference  │
    │  (OpenCV)    │           │   - Denoise    │         │ (VGG-Fer)   │
    └──────┬───────┘           │   - CLAHE      │         └──────┬──────┘
           │               │   - Sharpen     │                │
           v               └────────┬─────────┘                v
    ┌──────────────┐                │                  ┌──────────────┐
    │  Validate    │                v                  │  DeepFace    │
    │  Quality     │         ┌──────────────┐      │   Results    │
    └──────┬───────┘         │  Face Detect │      └──────┬───────┘
           │               │   (OpenCV)   │             │
           v               └──────┬───────┘             v
    ┌──────────────┐               │              ┌──────────────┐
    │ Confidence   │               v              │   Temporal   │
    │  Thresholds  │        ┌──────────────┐   │   Smoothing  │
    │               │        │ All Emotions │   │   (5-frame)  │
    └──────┬───────┘        └──────┬───────┘   └──────┬───────┘
           │                      │                  │
           v                      v                  v
    ┌──────────────┐        ┌──────────────┐   ┌──────────────┐
    │   Apply      │        │   Return      │   │     JSON     │
    │   Bias Corr. │        │   Response    │   │   Response   │
    └──────────────┘        └───────────────┘   └──────────────┘
```

## Installation

### Prerequisites

- Python 3.10 or higher
- Virtual environment (recommended)

### Setup

```bash
# Create virtual environment
python3.10 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

## Running

### Development

```bash
# From backend/ directory
cd app
python main.py
```

Server runs on `http://localhost:8000`

API docs available at `http://localhost:8000/docs`

### Production

```bash
# Using uvicorn directly
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4

# Or using gunicorn
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker
```

## API Endpoints

### POST /analyze-emotion

Analyzes emotion from a base64-encoded image.

**Request:**
```json
{
  "image": "base64_encoded_jpeg_without_prefix",
  "sessionId": "unique-session-id",
  "timestamp": 1735000000000
}
```

**Response:**
```json
{
  "emotion": "happy",
  "confidence": 0.81,
  "all_emotions": {
    "happy": 0.81,
    "neutral": 0.12,
    "sad": 0.04,
    "angry": 0.01,
    "fear": 0.01,
    "surprise": 0.01,
    "disgust": 0.00
  },
  "sessionId": "unique-session-id",
  "timestamp": 1735000000000,
  "processing_time_ms": 230
}
```

**Error Responses:**
- `202 Accepted` - Low confidence, frame skipped
- `400 Bad Request` - Invalid image data or quality too low
- `422 Unprocessable Entity` - No face detected

### POST /clear-session

Clears temporal smoothing data for a session.

**Request:**
```
POST /clear-session?session_id=unique-session-id
```

**Response:**
```json
{
  "status": "cleared",
  "session_id": "unique-session-id"
}
```

### GET /health

Health check endpoint.

**Response:**
```json
{
  "status": "healthy",
  "version": "1.0.0",
  "timestamp": "2024-12-26T12:00:00"
}
```

## Bias Correction System

The backend applies multi-level confidence thresholds to improve accuracy:

### 1. Minimum Confidence (0.55)
Ignores low-confidence frames that cause false sad/fear predictions.

### 2. Neutral Bias Correction
Prevents neutral faces from being classified as sad/fear.

```python
NEUTRAL_BIAS_THRESHOLD = 0.60  # Most emotions need 60%
STRONG_EMOTION_THRESHOLD = 0.50  # Happy/angry allowed at 50%
```

### 3. Strong Emotion Exception
Happy and anger are "strong emotions" that should be detected even at lower confidence.

### 4. Sad/Fear Suppression
These emotions are easily over-detected, requiring higher confidence (0.65).

## Configuration

Edit `app/main.py` to modify settings:

```python
# CORS settings
CORS_ORIGINS = [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3000",
]

# Temporal smoothing window (default: 5 frames)
temporal_smoother = TemporalSmoother(window_size=5)

# Emotion analyzer (VGG-Fer model)
emotion_analyzer = EmotionAnalyzer(
    model_name="VGG-Fer",
    enforce_detection=False
)
```

Edit `app/emotion.py` for preprocessing:

```python
# CLAHE clip limit (contrast enhancement)
MAX_CLAHE_CLIP = 3.0

# Sharpening blend ratio
MAX_SHARPEN_BLEND = 0.30  # 30% maximum
```

## Performance

- **Inference Time**: < 500ms per frame (CPU-only)
- **Smoothing Window**: 5 frames (5 seconds @ 1 fps)
- **Memory**: ~2GB RAM with TensorFlow
- **Concurrent Sessions**: 10+ (memory-based)
- **Supported Formats**: JPEG, PNG, WEBP

## Privacy & Compliance

- No video recording
- No image storage
- No biometric identification
- Session data exists in memory only
- Automatic session cleanup after 1 hour

## Troubleshooting

### DeepFace models not downloading
Models download automatically on first use. Ensure internet connection on first run.

### Out of memory errors
- Reduce smoothing window size: `TemporalSmoother(window_size=3)`
- Limit concurrent sessions
- Reduce image resolution from frontend

### Slow inference
- Ensure `opencv-python-headless` is installed (not full opencv)
- VGG-Fer is the fastest model for emotion recognition on CPU
- Image preprocessing adds ~50-100ms but improves accuracy

### "No face detected" errors
- Ensure image contains a clear, visible face
- Check image quality (lighting, resolution)
- Frontal faces work best than profiles

## Model Details

**VGG-Fer** - Trained on FER2013 dataset
- Specialized for facial expression recognition
- 48x48 input resolution
- 7 emotion outputs (happy, sad, angry, fear, surprise, disgust, neutral)
- Optimized for in-the-wild images

## License

MIT License - See root LICENSE file
