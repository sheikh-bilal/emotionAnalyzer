/**
 * Frame Capture Library
 *
 * Captures and processes video frames for emotion analysis.
 * Handles resizing, compression, and base64 encoding.
 */

import type {
  FrameCaptureConfig,
  FaceDetectionResult
} from "./types";

// =============================================================================
// Configuration
// =============================================================================

const DEFAULT_CONFIG: FrameCaptureConfig = {
  targetFPS: 1, // 1 frame per second
  targetWidth: 224,
  targetHeight: 224,
  jpegQuality: 0.8,
};

// =============================================================================
// Frame Capture Class
// =============================================================================

export class FrameCaptureManager {
  private config: FrameCaptureConfig;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private lastCaptureTime = 0;
  private isCapturing = false;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;

  constructor(config: Partial<FrameCaptureConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };

    // Create offscreen canvas for processing
    if (typeof document !== "undefined") {
      this.canvas = document.createElement("canvas");
      this.canvas.width = this.config.targetWidth;
      this.canvas.height = this.config.targetHeight;
      this.ctx = this.canvas.getContext("2d", { willReadFrequently: true });
    }
  }

  /**
   * Start periodic frame capture
   */
  start(
    videoElement: HTMLVideoElement,
    onFrameCaptured: (base64Image: string, timestamp: number) => void,
    faceCheck?: () => boolean
  ): void {
    if (this.isCapturing) {
      console.warn("Frame capture already active");
      return;
    }

    this.isCapturing = true;
    const intervalMs = 1000 / this.config.targetFPS;

    this.intervalId = setInterval(() => {
      this.captureFrame(videoElement, onFrameCaptured, faceCheck);
    }, intervalMs);
  }

  /**
   * Stop frame capture
   */
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isCapturing = false;
  }

  /**
   * Capture a single frame
   */
  private captureFrame(
    videoElement: HTMLVideoElement,
    onFrameCaptured: (base64Image: string, timestamp: number) => void,
    faceCheck?: () => boolean
  ): void {
    // Check video ready state
    if (videoElement.readyState < 2 || videoElement.videoWidth === 0) {
      return;
    }

    // Check for face presence if callback provided
    if (faceCheck && !faceCheck()) {
      console.log("No face detected, skipping frame capture");
      return;
    }

    try {
      const base64Image = this.extractAndProcessFrame(videoElement);
      const timestamp = Date.now();

      if (base64Image) {
        onFrameCaptured(base64Image, timestamp);
      }
    } catch (error) {
      console.error("Frame capture error:", error);
    }
  }

  /**
   * Extract, resize, and compress frame to base64
   */
  private extractAndProcessFrame(videoElement: HTMLVideoElement): string | null {
    if (!this.canvas || !this.ctx) {
      console.error("Canvas not initialized");
      return null;
    }

    // Draw video frame to canvas (resizes automatically)
    this.ctx.drawImage(
      videoElement,
      0,
      0,
      this.config.targetWidth,
      this.config.targetHeight
    );

    // Convert to base64 JPEG
    const base64 = this.canvas.toDataURL(
      "image/jpeg",
      this.config.jpegQuality
    );

    // Remove data URL prefix (backend expects raw base64)
    const base64Data = base64.split(",")[1];

    return base64Data;
  }

  /**
   * Capture a single frame on demand (not on interval)
   */
  captureSingleFrame(videoElement: HTMLVideoElement): string | null {
    if (videoElement.readyState < 2) {
      console.warn("Video not ready for capture");
      return null;
    }

    return this.extractAndProcessFrame(videoElement);
  }

  /**
   * Check if currently capturing
   */
  isActive(): boolean {
    return this.isCapturing;
  }

  /**
   * Clean up resources
   */
  dispose(): void {
    this.stop();
    this.canvas = null;
    this.ctx = null;
  }
}

// =============================================================================
// API Communication
// =============================================================================

/**
 * Send frame to backend for emotion analysis
 */
export async function analyzeEmotion(
  base64Image: string,
  sessionId: string,
  apiUrl: string = "/api/analyze-emotion"
): Promise<Response> {
  const payload = {
    image: base64Image,
    session_id: sessionId,
    timestamp: Date.now(),
  };

  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({
      detail: "Unknown error",
    }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response;
}

/**
 * Clear session data on backend
 */
export async function clearSession(
  sessionId: string,
  apiUrl: string = "/api/clear-session"
): Promise<void> {
  await fetch(`${apiUrl}?session_id=${sessionId}`, {
    method: "POST",
  });
}

// =============================================================================
// Session ID Generation
// =============================================================================

/**
 * Generate a unique session ID
 */
export function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

// =============================================================================
// Frame Quality Validation
// =============================================================================

/**
 * Validate frame quality before sending to backend
 */
export function validateFrameQuality(
  videoElement: HTMLVideoElement
): { valid: boolean; reason?: string } {
  // Check video dimensions
  if (videoElement.videoWidth < 200 || videoElement.videoHeight < 200) {
    return { valid: false, reason: "Video resolution too low" };
  }

  // Check if video is actually playing
  if (videoElement.paused || videoElement.ended) {
    return { valid: false, reason: "Video not playing" };
  }

  // Check ready state
  if (videoElement.readyState < 2) {
    return { valid: false, reason: "Video not ready" };
  }

  return { valid: true };
}

// =============================================================================
// Frame Rate Limiter
// =============================================================================

/**
 * Frame rate limiter utility
 */
export class FrameRateLimiter {
  private lastCallTime = 0;
  private minInterval: number;

  constructor(fps: number) {
    this.minInterval = 1000 / fps;
  }

  /**
   * Check if enough time has passed since last call
   */
  canProceed(): boolean {
    const now = Date.now();
    if (now - this.lastCallTime >= this.minInterval) {
      this.lastCallTime = now;
      return true;
    }
    return false;
  }

  /**
   * Reset the limiter
   */
  reset(): void {
    this.lastCallTime = 0;
  }

  /**
   * Update target FPS
   */
  setFPS(fps: number): void {
    this.minInterval = 1000 / fps;
  }
}
