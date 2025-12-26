/**
 * Face Detection Library using MediaPipe
 *
 * Client-side face detection to filter frames before sending to backend.
 * Only frames with detected faces are sent for emotion analysis.
 */

import { FaceDetection, FaceDetectionOptions } from "@mediapipe/face_detection";
import type {
  FaceDetectionResult,
  MediaPipeFaceDetection,
  CameraConstraints
} from "./types";

// =============================================================================
// Configuration
// =============================================================================

const DEFAULT_DETECTION_CONFIDENCE = 0.5;
const DEFAULT_MODEL_COMPLEXITY = 0; // 0 = faster, 1 = more accurate

// =============================================================================
// MediaPipe Face Detection Manager
// =============================================================================

export class FaceDetectorManager {
  private faceDetection: FaceDetection | null = null;
  private isInitialized = false;
  private onFaceDetectedCallback?: (result: FaceDetectionResult) => void;

  /**
   * Initialize MediaPipe Face Detection
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      this.faceDetection = new FaceDetection(
        new FaceDetectionOptions({
          model: "short", // 'short' = closer faces, 'full' = full body
          minDetectionConfidence: DEFAULT_DETECTION_CONFIDENCE,
        })
      );

      // Set up event handlers for results
      this.faceDetection.onResults((results) => {
        this.handleDetectionResults(results);
      });

      await this.faceDetection.initialize();
      this.isInitialized = true;
      console.log("Face detection initialized successfully");
    } catch (error) {
      console.error("Failed to initialize face detection:", error);
      throw new Error("Face detection initialization failed");
    }
  }

  /**
   * Set callback for face detection results
   */
  onFaceDetected(callback: (result: FaceDetectionResult) => void): void {
    this.onFaceDetectedCallback = callback;
  }

  /**
   * Process a video frame for face detection
   */
  async detectFaces(videoElement: HTMLVideoElement): Promise<FaceDetectionResult> {
    if (!this.isInitialized || !this.faceDetection) {
      throw new Error("Face detection not initialized");
    }

    if (videoElement.readyState < 2) {
      return { detected: false, confidence: 0 };
    }

    try {
      await this.faceDetection.send({ image: videoElement });
      // Results are handled in handleDetectionResults callback
      return { detected: false, confidence: 0 }; // Placeholder, actual result comes via callback
    } catch (error) {
      console.error("Face detection error:", error);
      return { detected: false, confidence: 0 };
    }
  }

  /**
   * Handle detection results from MediaPipe
   */
  private handleDetectionResults(results: MediaPipeFaceDetection): void {
    if (!this.onFaceDetectedCallback) {
      return;
    }

    const detections = results.detection;

    if (detections && detections.boundingBox) {
      const bbox = detections.boundingBox;

      this.onFaceDetectedCallback({
        detected: true,
        confidence: detections.score[0] || 0,
        boundingBox: {
          x: bbox.origin.x,
          y: bbox.origin.y,
          width: bbox.size.width,
          height: bbox.size.height,
        },
      });
    } else {
      this.onFaceDetectedCallback({
        detected: false,
        confidence: 0,
      });
    }
  }

  /**
   * Clean up resources
   */
  dispose(): void {
    if (this.faceDetection) {
      this.faceDetection.close();
      this.faceDetection = null;
    }
    this.isInitialized = false;
  }

  /**
   * Check if initialized
   */
  isActive(): boolean {
    return this.isInitialized;
  }
}

// =============================================================================
// Camera Management
// =============================================================================

/**
 * Request camera access with getUserMedia
 */
export async function requestCameraAccess(
  constraints?: Partial<CameraConstraints>
): Promise<MediaStream> {
  const defaultConstraints: CameraConstraints = {
    video: {
      width: { ideal: 1280 },
      height: { ideal: 720 },
      facingMode: "user",
      frameRate: { ideal: 30 },
    },
  };

  const mergedConstraints = {
    video: { ...defaultConstraints.video, ...constraints?.video },
  };

  try {
    const stream = await navigator.mediaDevices.getUserMedia(mergedConstraints);
    return stream;
  } catch (error) {
    console.error("Camera access denied:", error);
    throw new Error("Camera access is required for emotion estimation. Please enable camera permissions.");
  }
}

/**
 * Stop all camera tracks
 */
export function stopCameraStream(stream: MediaStream): void {
  stream.getTracks().forEach((track) => {
    track.stop();
  });
}

// =============================================================================
// Face Detection Utilities
// =============================================================================

/**
 * Simple face presence check using canvas
 * This is a lightweight alternative when MediaPipe is not available
 */
export function simpleFacePresenceCheck(
  videoElement: HTMLVideoElement,
  threshold: number = 0.3
): boolean {
  try {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    if (!ctx) {
      return false;
    }

    // Get current frame
    canvas.width = videoElement.videoWidth;
    canvas.height = videoElement.videoHeight;
    ctx.drawImage(videoElement, 0, 0);

    // Simple brightness/contrast check as a proxy for "something visible"
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    // Calculate average brightness and variance
    let totalBrightness = 0;
    const brightnessValues: number[] = [];

    for (let i = 0; i < data.length; i += 4) {
      const brightness = (data[i] + data[i + 1] + data[i + 2]) / 3;
      totalBrightness += brightness;
      brightnessValues.push(brightness);
    }

    const avgBrightness = totalBrightness / (data.length / 4);

    // Calculate variance
    let variance = 0;
    for (const brightness of brightnessValues) {
      variance += (brightness - avgBrightness) ** 2;
    }
    variance /= brightnessValues.length;

    // If image has reasonable brightness and contrast, likely has content
    return avgBrightness > 30 && avgBrightness < 230 && variance > 100;
  } catch (error) {
    console.error("Face presence check failed:", error);
    return false;
  }
}

// =============================================================================
// React Hook Helper
// =============================================================================

/**
 * Create a singleton face detector instance
 */
let singletonDetector: FaceDetectorManager | null = null;

export function getFaceDetector(): FaceDetectorManager {
  if (!singletonDetector) {
    singletonDetector = new FaceDetectorManager();
  }
  return singletonDetector;

}

/**
 * Reset the singleton detector (useful for cleanup)
 */
export function resetFaceDetector(): void {
  if (singletonDetector) {
    singletonDetector.dispose();
    singletonDetector = null;
  }
}
