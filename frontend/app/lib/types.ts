// =============================================================================
// Type Definitions for FaceAnalyzer Frontend
// =============================================================================

/**
 * Emotion labels supported by the system
 */
export type EmotionLabel =
  | "happy"
  | "neutral"
  | "sad"
  | "angry"
  | "fear"
  | "surprise"
  | "disgust";

/**
 * All emotion scores from the backend
 */
export interface EmotionScores {
  happy: number;
  neutral: number;
  sad: number;
  angry: number;
  fear: number;
  surprise: number;
  disgust: number;
}

/**
 * API Response from /analyze-emotion endpoint
 */
export interface EmotionResponse {
  emotion: EmotionLabel;
  confidence: number;
  all_emotions: EmotionScores;
  session_id: string;
  timestamp: number;
  processing_time_ms?: number;
}

/**
 * API Request payload for /analyze-emotion
 */
export interface EmotionRequest {
  image: string; // Base64 JPEG without prefix
  session_id: string;
  timestamp: number;
}

/**
 * Single emotion history entry for charts
 */
export interface EmotionHistoryEntry {
  timestamp: number;
  emotion: EmotionLabel;
  confidence: number;
  all_emotions: EmotionScores;
}

/**
 * Application state for camera
 */
export type CameraState = "idle" | "requesting" | "active" | "stopped" | "error";

/**
 * Application state for analysis
 */
export type AnalysisState = "idle" | "initializing" | "analyzing" | "ready";

/**
 * Configuration for frame capture
 */
export interface FrameCaptureConfig {
  targetFPS: number; // Frames per second to capture (default: 1)
  targetWidth: number; // Resize width (default: 224)
  targetHeight: number; // Resize height (default: 224)
  jpegQuality: number; // JPEG quality 0-1 (default: 0.8)
}

/**
 * Face detection result
 */
export interface FaceDetectionResult {
  detected: boolean;
  confidence: number;
  boundingBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

/**
 * Emotion display metadata
 */
export interface EmotionMetadata {
  label: EmotionLabel;
  displayName: string;
  emoji: string;
  color: string;
  description: string;
}

/**
 * MediaPipe face detection result
 */
export interface MediaPipeFaceDetection {
  detection: {
    score: number[];
    labelData: { score: number; className: string }[];
    boundingBox: {
      origin: { x: number; y: number };
      size: { width: number; height: number };
    } | null;
  } | null;
}

/**
 * Camera constraints for getUserMedia
 */
export interface CameraConstraints {
  video: {
    width: { ideal: number };
    height: { ideal: number };
    facingMode?: "user" | "environment";
    frameRate?: { ideal: number };
  };
}

/**
 * User profile information
 */
export interface UserProfile {
  id: string;
  name: string;
  age: number;
  gender: "Male" | "Female" | "Other" | "Unknown";
  address: string;
  phone: string;
  avatar?: string; // Base64 or URL
  lastSeen?: number;
}

/**
 * User detection status
 */
export type UserDetectionStatus = "unknown" | "detecting" | "identified" | "not_found";
