/**
 * Camera Component
 *
 * Handles webcam access and displays the live video feed.
 * Security/analysis themed design with HUD elements.
 */

"use client";

import React, {
  useRef,
  useEffect,
  useState,
  useImperativeHandle,
  forwardRef,
} from "react";
import type { CameraState } from "../lib/types";

export interface CameraHandle {
  getVideoElement: () => HTMLVideoElement | null;
}

interface CameraProps {
  isActive: boolean;
  onReady?: () => void;
  onError?: (error: string) => void;
}

export default forwardRef<CameraHandle, CameraProps>(function Camera(
  { isActive, onReady, onError },
  ref
) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraState, setCameraState] = useState<CameraState>("idle");
  const [error, setError] = useState<string | null>(null);

  // Expose video element to parent via ref
  useImperativeHandle(ref, () => ({
    getVideoElement: () => videoRef.current,
  }));

  // Start camera when isActive becomes true
  useEffect(() => {
    if (!isActive) {
      stopCamera();
      return;
    }

    startCamera();

    return () => {
      stopCamera();
    };
  }, [isActive]);

  const startCamera = async () => {
    try {
      setCameraState("requesting");
      setError(null);

      const constraints: MediaStreamConstraints = {
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user",
          frameRate: { ideal: 30 },
        },
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraState("active");

        videoRef.current.onloadedmetadata = () => {
          if (onReady) {
            onReady();
          }
        };
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Failed to access camera. Please ensure camera permissions are granted.";
      setError(errorMessage);
      setCameraState("error");
      if (onError) {
        onError(errorMessage);
      }
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.stop();
      });
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraState("stopped");
  };

  return (
    <div
      className="bg-gray-900 border border-gray-700 rounded-2xl overflow-hidden shadow-2xl relative w-full"
      style={{ aspectRatio: "16/9" }}
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-full h-full object-cover transform -scale-x-100"
      />

      {/* HUD Overlay - Always present when active */}
      {cameraState === "active" && (
        <div className="absolute inset-0 pointer-events-none">
          {/* Corner Brackets */}
          <div className="absolute top-4 left-4 w-12 h-12 border-t-2 border-l-2 border-cyan-500/50" />
          <div className="absolute top-4 right-4 w-12 h-12 border-t-2 border-r-2 border-cyan-500/50" />
          <div className="absolute bottom-4 left-4 w-12 h-12 border-b-2 border-l-2 border-cyan-500/50" />
          <div className="absolute bottom-4 right-4 w-12 h-12 border-b-2 border-r-2 border-cyan-500/50" />

          {/* Center Crosshair */}
          <div className="absolute inset-0 flex items-center justify-center opacity-30">
            <div className="w-32 h-32 border border-cyan-500/30 rounded-full" />
            <div className="absolute w-1 h-4 bg-cyan-500/50" />
            <div className="absolute w-4 h-1 bg-cyan-500/50" />
          </div>

          {/* Grid Overlay */}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `
              linear-gradient(rgba(6, 182, 212, 0.05) 1px, transparent 1px),
              linear-gradient(90deg, rgba(6, 182, 212, 0.05) 1px, transparent 1px)
            `,
              backgroundSize: "50px 50px",
            }}
          />

          {/* Top Info Bar */}
          <div className="absolute top-3 left-3 right-3">
            <div className="flex items-center justify-between">
              {/* Recording Indicator */}
              <div className="flex items-center gap-2 px-3 py-1 rounded bg-black/60 backdrop-blur-sm">
                <div className="relative">
                  <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                  <div className="absolute inset-0 w-2 h-2 bg-red-500 rounded-full animate-ping"></div>
                </div>
                <span className="text-[10px] font-mono text-white">
                  LIVE_FEED
                </span>
              </div>

              {/* Resolution Badge */}
              <div className="px-3 py-1 rounded bg-black/60 backdrop-blur-sm">
                <span className="text-[10px] font-mono text-gray-400">
                  HD_720p
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Info Bar */}
          <div className="absolute bottom-3 left-3 right-3">
            <div className="flex items-center justify-between">
              {/* Session Info */}
              <div className="px-3 py-1 rounded bg-black/60 backdrop-blur-sm">
                <span className="text-[10px] font-mono text-cyan-400">
                  SESSION_ACTIVE
                </span>
              </div>

              {/* Privacy Notice */}
              <div className="px-3 py-1 rounded bg-black/60 backdrop-blur-sm">
                <span className="text-[10px] font-mono text-gray-500">
                  NO_STORAGE
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {cameraState === "requesting" && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900/90">
          <div className="text-center">
            <div className="relative w-16 h-16 mx-auto mb-4">
              <div className="absolute inset-0 border-2 border-gray-700 rounded-full"></div>
              <div className="absolute inset-0 border-2 border-cyan-500 rounded-full animate-spin border-t-transparent"></div>
            </div>
            <p className="text-white font-medium text-sm">
              Initializing Camera...
            </p>
            <p className="text-gray-500 text-xs font-mono mt-1">
              ACCESS_HARDWARE
            </p>
          </div>
        </div>
      )}

      {/* Error State */}
      {cameraState === "error" && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900/95">
          <div className="text-center p-6 max-w-sm">
            <div className="w-16 h-16 bg-red-500/20 rounded-xl flex items-center justify-center mx-auto mb-4 border border-red-500/30">
              <svg
                className="w-8 h-8 text-red-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
            <h3 className="text-white font-semibold text-sm mb-2">
              Camera Error
            </h3>
            <p className="text-gray-500 text-xs">
              {error || "Unable to access camera"}
            </p>
          </div>
        </div>
      )}

      {/* Stopped State */}
      {cameraState === "stopped" && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
          <div className="text-center">
            <svg
              className="w-12 h-12 text-gray-700 mx-auto mb-3"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
            <p className="text-gray-600 text-xs font-mono">CAMERA_OFFLINE</p>
          </div>
        </div>
      )}
    </div>
  );
});
