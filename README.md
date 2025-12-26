# FaceAnalyzer

Real-time emotion estimation from facial expressions.

A privacy-first web application that analyzes facial expressions to estimate emotions. Supports both **live webcam analysis** and **static image upload** with detailed results. Built with Next.js frontend and Python FastAPI backend, using only free and open-source tools.

## Features

### Live Feed Mode

- **Real-time Analysis**: Live emotion estimation from webcam at 1 fps
- **Timeline Visualization**: 60-second emotion history chart
- **Privacy-First**: No video recording, no image storage, in-memory session data only
- **Temporal Smoothing**: Stable emotion predictions using 5-frame rolling window
- **Client-Side Face Detection**: MediaPipe for efficient browser-based filtering

### Image Upload Mode

- **Static Image Analysis**: Upload any face photo for emotion detection
- **Detailed Results**: Fancy modal showing image with emotion breakdown
- **Analysis Reasoning**: Explains why each emotion was detected
- **Emotion Breakdown**: Visual display of all 7 emotions with percentages
- **Quick Upload**: Drag & drop or click to upload interface

## Tech Stack

### Frontend

- Next.js 15.5.9 (App Router)
- React 18
- TypeScript
- Tailwind CSS
- MediaPipe (face detection)
- Recharts (visualization)

### Backend

- Python 3.10+
- FastAPI
- DeepFace (emotion inference with VGG-Fer model)
- OpenCV (image processing)
- NumPy (array operations)

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Browser (Next.js)                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────┐    ┌──────────────────┐                       │
│  │   Mode       │ -> │   Live Feed      │                       │
│  │  Selection   │    │   or Upload      │                       │
│  └──────────────┘    └────────┬─────────┘                       │
│                                │                                  │
│     ┌──────────────────────────┴───────────────┐                │
│     │                                      │                  │
│     v                                      v                  │
│  ┌──────────────┐                    ┌──────────────┐           │
│  │   Consent    │                    │  Image       │           │
│  │    Modal     │                    │  Upload      │           │
│  └──────┬───────┘                    └──────┬───────┘           │
│         │                                   │                    │
│         v                                   v                    │
│  ┌──────────────┐                   ┌──────────────┐            │
│  │    Camera    │                   │  File Reader │            │
│  │  (WebRTC)     │                   │   + API      │            │
│  └──────┬───────┘                   └──────┬───────┘            │
│         │                                  │                     │
│         v                                   v                     │
│  ┌──────────────┐                   ┌──────────────┐            │
│  │  Face Detect │                   │  Base64      │            │
│  │ (MediaPipe)  │                   │  Encoding    │            │
│  └──────┬───────┘                   └──────┬───────┘            │
│         │                                  │                     │
│         v                                   v                     │
│  ┌──────────────┐                   ┌──────────────┐            │
│  │ Frame Sample │                   │   API Call   │            │
│  │   (1 fps)    │                   │ POST /analyze│            │
│  └──────┬───────┘                   └──────┬───────┘            │
│         │                                  │                     │
│         └──────────────┬───────────────────┘                     │
│                        │                                         │
│                        v                                         │
│                 ┌──────────────┐                                 │
│                 │   API Call   │                                 │
│                 │ POST /analyze│                                 │
│                 └──────┬───────┘                                 │
└─────────────────────────────┼─────────────────────────────────────┘
                              │
                              v
┌─────────────────────────────────────────────────────────────────┐
│                      Backend (FastAPI)                           │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐    ┌───────────────┐    ┌─────────────────┐ │
│  │   Decode     │ -> │  Emotion      │ -> │   Temporal      │ │
│  │   Image      │    │  Inference    │    │   Smoothing     │ │
│  │  (OpenCV)    │    │ (VGG-Fer)     │    │   (5-frame)      │ │
│  └──────────────┘    └───────────────┘    └─────────────────┘ │
│      │                                                  │       │
│      v                                                  v       │
│  ┌──────────────┐                              ┌─────────────┐    │
│  │   Enhanced   │                              │   Confidence│    │
│  │ Preprocessing│                              │  Thresholds │    │
│  │   (CLAHE,    │                              │             │    │
│  │  Denoise)    │                              └─────────────┘    │
│  └──────────────┘                                                   │
│      │                                                              │
│      v                                                              │
│  ┌──────────────┐                                                   │
│  │   JSON       │                                                   │
│  │  Response    │                                                   │
│  └──────────────┘                                                   │
└─────────────────────────────────────────────────────────────────┘
```

## Project Structure

```
FaceAnalyzer/
├── backend/
│   ├── app/
│   │   ├── main.py           # FastAPI entry point & bias correction
│   │   ├── emotion.py        # VGG-Fer emotion inference module
│   │   └── smoothing.py      # Temporal smoothing logic
│   ├── requirements.txt
│   └── README.md
│
└── frontend/
    ├── app/
    │   ├── components/
    │   │   ├── Camera.tsx            # Webcam component
    │   │   ├── ConsentModal.tsx      # Camera consent modal
    │   │   ├── ModeSelection.tsx     # Live/Upload mode selection
    │   │   ├── ImageUpload.tsx       # Image upload modal
    │   │   ├── ImageResult.tsx       # Image analysis results modal
    │   │   ├── EmotionDisplay.tsx    # Live feed emotion display
    │   │   └── EmotionChart.tsx      # Timeline chart
    │   ├── lib/
    │   │   ├── faceDetection.ts      # MediaPipe face detection
    │   │   ├── frameCapture.ts       # Frame capture & API calls
    │   │   ├── emotionMetadata.ts    # Emotion display helpers
    │   │   └── types.ts              # TypeScript types
    │   ├── page.tsx                  # Main application page
    │   ├── layout.tsx
    │   └── globals.css
    ├── package.json
    ├── tsconfig.json
    ├── tailwind.config.ts
    └── next.config.js
```

## Installation

### Prerequisites

- Python 3.10 or higher
- Node.js 18 or higher
- Virtual environment (recommended)

### Backend Setup

```bash
cd backend

# Create virtual environment
python3.10 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the server
cd app
python main.py
```

Backend will run on `http://localhost:8000`

API docs: `http://localhost:8000/docs`

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Create environment file
echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local

# Run development server
npm run dev
```

Frontend will run on `http://localhost:3000`

## Running the Application

### Development Mode

**Terminal 1 - Backend:**

```bash
cd backend/app
python main.py
```

**Terminal 2 - Frontend:**

```bash
cd frontend
npm run dev
```

Then open `http://localhost:3000` in your browser.

### Production Mode

**Backend:**

```bash
cd backend
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

**Frontend:**

```bash
cd frontend
npm run build
npm start
```

## Usage

### Live Feed Mode

1. Open the application
2. Select "Live Feed" from mode selection
3. Accept camera consent and allow camera permissions
4. Position your face within the camera frame
5. View real-time emotion estimation results

### Image Upload Mode

1. Open the application
2. Select "Upload Image" from mode selection
3. Drag & drop or click to select an image
4. Wait for analysis to complete
5. View detailed results with:
   - Emotion classification with confidence
   - Analysis reasoning explaining detected features
   - All 7 emotions breakdown with percentages

## Supported Emotions

| Emotion  | Description                                                     |
| -------- | --------------------------------------------------------------- |
| Happy    | Positive indicators: upturned mouth, crow's feet, raised cheeks |
| Sad      | Downturned mouth, drooping eyelids, inner eyebrow raiser        |
| Angry    | Furrowed brows, pressed lips, tense facial muscles              |
| Fear     | Widened eyes, raised eyebrows, stretched mouth                  |
| Surprise | Arched eyebrows, widened eyes, open mouth                       |
| Disgust  | Wrinkled nose, upper lip raised                                 |
| Neutral  | Relaxed facial muscles, balanced features                       |

## API Endpoints

### POST /analyze-emotion

Analyzes emotion from a base64-encoded image.

**Request:**

```json
{
  "image": "base64_encoded_jpeg",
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
    "disgust": 0.0
  },
  "sessionId": "unique-session-id",
  "timestamp": 1735000000000,
  "processing_time_ms": 230
}
```

### POST /clear-session

Clears temporal smoothing data for a session.

### GET /health

Health check endpoint.

## Configuration

### Backend Bias Correction

The backend applies confidence thresholds to reduce false predictions:

```python
# Minimum confidence for all emotions
MIN_CONFIDENCE = 0.55

# Neutral bias threshold for non-strong emotions
NEUTRAL_BIAS_THRESHOLD = 0.60

# Lower threshold for strong emotions (happy, angry)
STRONG_EMOTION_THRESHOLD = 0.50

# Higher threshold for sad/fear (easily over-detected)
SAD_FEAR_CONFIDENCE_THRESHOLD = 0.65
```

### Frontend Configuration

Edit `frontend/app/page.tsx`:

```typescript
const API_URL = process.env.NEXT_PUBLIC_API_URL || "/api";
const ANALYSIS_INIT_DELAY = 2000; // ms before showing results
const MAX_HISTORY_SIZE = 60; // seconds of history
```

## Performance

- **Inference Time**: < 500ms per frame (CPU-only)
- **Frame Rate**: 1 fps sampling (live feed)
- **Smoothing Window**: 5 frames
- **Memory**: ~2GB RAM with TensorFlow
- **Supported Formats**: JPG, PNG, WEBP

## Privacy & Compliance

- No video recording
- No image storage
- No biometric identification
- Session data exists in memory only
- Real-time processing only

The application estimates emotions based on facial expressions. It does not:

- Read emotions or feelings
- Make mental health inferences
- Identify individuals
- Store any biometric data

## Troubleshooting

### DeepFace models not downloading

Models download automatically on first run. Ensure internet connection on first use.

### CORS errors

Check that `CORS_ORIGINS` in `backend/app/main.py` includes your frontend URL.

### Camera not working (Live Feed)

- Check browser permissions
- Ensure HTTPS (or localhost)
- Try a different browser

### Image upload not working

- Check file format (JPG, PNG, WEBP only)
- Ensure image contains a visible face
- Check browser console for errors

### Slow inference

- Ensure `opencv-python-headless` is installed
- VGG-Fer model is optimized for CPU
- Consider reducing image resolution

## License

MIT License

## Disclaimer

This application estimates emotions based on facial expressions using AI models. It is not intended to:

- Diagnose medical or psychological conditions
- Make decisions about human emotional states
- Replace professional mental health assessment

Results are estimations based on visible facial expressions and may not reflect actual emotional states.
