/**
 * FaceAnalyzer Main Page
 *
 * Emotion estimation from facial expressions.
 * Privacy-focused, no video storage.
 *
 * Architecture:
 * 1. User selects mode: Live Feed or Image Upload
 * 2. Live Feed: Camera-based real-time analysis
 * 3. Image Upload: Upload photo for analysis with detailed results
 */

"use client";

import React, { useState, useRef, useEffect } from "react";
import Camera, { CameraHandle } from "./components/Camera";
import ConsentModal from "./components/ConsentModal";
import EmotionDisplay from "./components/EmotionDisplay";
import EmotionChart from "./components/EmotionChart";
import ModeSelection from "./components/ModeSelection";
import ImageUpload from "./components/ImageUpload";
import ImageResult from "./components/ImageResult";
import {
  analyzeEmotion,
  clearSession,
  generateSessionId,
  FrameCaptureManager,
} from "./lib/frameCapture";
import type { EmotionResponse, EmotionHistoryEntry, AnalysisState } from "./lib/types";

// =============================================================================
// Configuration
// =============================================================================
const API_URL = process.env.NEXT_PUBLIC_API_URL || "/api";
const ANALYSIS_INIT_DELAY = 2000;
const MAX_HISTORY_SIZE = 60;

// =============================================================================
// Types
// =============================================================================
type AppMode = "mode_selection" | "live_feed_consent" | "live_feed" | "image_upload" | "image_result";

// =============================================================================
// Main Application Component
// =============================================================================
export default function Home() {
  // =========================================================================
  // State
  // =========================================================================
  const [appMode, setAppMode] = useState<AppMode>("mode_selection");
  const [hasCameraConsent, setHasCameraConsent] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [analysisState, setAnalysisState] = useState<AnalysisState>("idle");
  const [emotionData, setEmotionData] = useState<EmotionResponse | null>(null);
  const [emotionHistory, setEmotionHistory] = useState<EmotionHistoryEntry[]>([]);
  const [sessionId] = useState(generateSessionId());
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [imageResult, setImageResult] = useState<EmotionResponse | null>(null);

  // Refs
  const cameraRef = useRef<CameraHandle>(null);
  const frameCaptureRef = useRef<FrameCaptureManager | null>(null);
  const analysisStartRef = useRef<number | null>(null);

  // =========================================================================
  // Mode Selection Handlers
  // =========================================================================
  const handleSelectLiveFeed = () => {
    setAppMode("live_feed_consent");
  };

  const handleSelectImageUpload = () => {
    setAppMode("image_upload");
  };

  // =========================================================================
  // Camera Consent Handlers
  // =========================================================================
  const handleAcceptConsent = () => {
    setHasCameraConsent(true);
    setIsCameraActive(true);
    setAppMode("live_feed");
  };

  const handleDeclineConsent = () => {
    setHasCameraConsent(false);
    setAppMode("mode_selection");
  };

  // =========================================================================
  // Camera Ready Handler
  // =========================================================================
  const handleCameraReady = () => {
    const videoElement = cameraRef.current?.getVideoElement();
    if (videoElement) {
      startFrameCapture(videoElement);
    }
  };

  // =========================================================================
  // Frame Capture & Analysis
  // =========================================================================
  const startFrameCapture = (videoElement: HTMLVideoElement) => {
    if (!frameCaptureRef.current) {
      frameCaptureRef.current = new FrameCaptureManager({
        targetFPS: 1,
        targetWidth: 224,
        targetHeight: 224,
        jpegQuality: 0.8,
      });
    }

    const faceCheck = () => {
      return true;
    };

    frameCaptureRef.current.start(videoElement, handleFrameCaptured, faceCheck);

    analysisStartRef.current = Date.now();
    setAnalysisState("initializing");

    setTimeout(() => {
      setAnalysisState("analyzing");
    }, ANALYSIS_INIT_DELAY);
  };

  const stopFrameCapture = () => {
    if (frameCaptureRef.current) {
      frameCaptureRef.current.stop();
    }
    setAnalysisState("idle");
    setEmotionData(null);
    setEmotionHistory([]);
  };

  const handleStopAnalysis = () => {
    stopFrameCapture();
    setIsCameraActive(false);
    setHasCameraConsent(false);
    setAppMode("mode_selection");
  };

  const handleFrameCaptured = async (base64Image: string, timestamp: number) => {
    try {
      const response = await analyzeEmotion(base64Image, sessionId, `${API_URL}/analyze-emotion`);

      if (response.status === 202) {
        console.log("Low confidence frame skipped for accuracy");
        return;
      }

      if (!response.ok) {
        console.error(`Analysis failed with status ${response.status}`);
        return;
      }

      const data: EmotionResponse = await response.json();
      setEmotionData(data);

      if (analysisState === "initializing" || analysisState === "analyzing") {
        setAnalysisState("ready");
      }

      setEmotionHistory((prev) => {
        const newEntry: EmotionHistoryEntry = {
          timestamp: data.timestamp,
          emotion: data.emotion,
          confidence: data.confidence,
          all_emotions: data.all_emotions,
        };

        const newHistory = [...prev, newEntry];

        if (newHistory.length > MAX_HISTORY_SIZE) {
          return newHistory.slice(-MAX_HISTORY_SIZE);
        }

        return newHistory;
      });

    } catch (error) {
      console.error("Emotion analysis failed:", error);
    }
  };

  // =========================================================================
  // Image Upload Handlers
  // =========================================================================
  const handleImageUpload = async (file: File) => {
    setIsUploadingImage(true);

    try {
      // Create object URL for preview
      const objectUrl = URL.createObjectURL(file);
      setUploadedImageUrl(objectUrl);

      // Convert file to base64
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        const base64Data = base64String.split(",")[1];

        try {
          const response = await analyzeEmotion(base64Data, sessionId, `${API_URL}/analyze-emotion`);

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ detail: "Unknown error" }));
            console.error("Analysis failed:", errorData);
            alert(`Analysis failed: ${errorData.detail || "Unknown error"}`);
            setIsUploadingImage(false);
            return;
          }

          const data: EmotionResponse = await response.json();
          setImageResult(data);
          setIsUploadingImage(false);
          setAppMode("image_result");

        } catch (error) {
          console.error("Error analyzing uploaded image:", error);
          alert("Failed to analyze the uploaded image. Please try again.");
          setIsUploadingImage(false);
        }
      };

      reader.onerror = () => {
        console.error("Failed to read file");
        alert("Failed to read the uploaded file. Please try again.");
        setIsUploadingImage(false);
      };

      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Error processing file:", error);
      setIsUploadingImage(false);
    }
  };

  const handleCancelUpload = () => {
    setAppMode("mode_selection");
  };

  const handleCloseResult = () => {
    // Clean up
    if (uploadedImageUrl) {
      URL.revokeObjectURL(uploadedImageUrl);
    }
    setUploadedImageUrl(null);
    setImageResult(null);
    setAppMode("mode_selection");
  };

  // =========================================================================
  // Cleanup
  // =========================================================================
  useEffect(() => {
    return () => {
      if (frameCaptureRef.current) {
        frameCaptureRef.current.dispose();
      }

      if (sessionId) {
        clearSession(sessionId, `${API_URL}/clear-session`).catch(() => {
          // Ignore cleanup errors
        });
      }

      if (uploadedImageUrl) {
        URL.revokeObjectURL(uploadedImageUrl);
      }
    };
  }, [sessionId, uploadedImageUrl]);

  // =========================================================================
  // Render
  // =========================================================================
  return (
    <main className="min-h-screen bg-black text-white">
      {/* Background Effects */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-black to-gray-900" />
        <div className="absolute inset-0 opacity-30" style={{
          backgroundImage: `
            radial-gradient(circle at 25% 25%, rgba(6, 182, 212, 0.1) 0%, transparent 50%),
            radial-gradient(circle at 75% 75%, rgba(59, 130, 246, 0.1) 0%, transparent 50%)
          `
        }} />
      </div>

      {/* Mode Selection Modal */}
      {appMode === "mode_selection" && (
        <ModeSelection
          onSelectLiveFeed={handleSelectLiveFeed}
          onSelectImageUpload={handleSelectImageUpload}
        />
      )}

      {/* Camera Consent Modal */}
      {appMode === "live_feed_consent" && (
        <ConsentModal
          onAccept={handleAcceptConsent}
          onDecline={handleDeclineConsent}
        />
      )}

      {/* Image Upload Modal */}
      {appMode === "image_upload" && (
        <ImageUpload
          onUpload={handleImageUpload}
          onCancel={handleCancelUpload}
          isUploading={isUploadingImage}
        />
      )}

      {/* Image Result Modal */}
      {appMode === "image_result" && uploadedImageUrl && imageResult && (
        <ImageResult
          imageData={uploadedImageUrl}
          emotionData={imageResult}
          onClose={handleCloseResult}
        />
      )}

      {/* Main Content (only shown in live feed mode) */}
      {appMode === "live_feed" && (
        <div className="relative z-10 container mx-auto px-4 py-6 max-w-7xl">
          {/* Header */}
          <header className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                {/* Logo */}
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
                  <svg
                    className="w-6 h-6 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                    />
                  </svg>
                </div>

                <div>
                  <h1 className="text-2xl font-bold tracking-tight">FaceAnalyzer</h1>
                  <p className="text-xs text-gray-500 font-mono">LIVE_FEED_MODE</p>
                </div>
              </div>

              {/* Right Side: Status Badge + Stop Button */}
              <div className="flex items-center gap-3">
                {/* Status Badge */}
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-900 border border-gray-800">
                  <div className={`w-2 h-2 rounded-full ${
                    isCameraActive ? 'bg-green-500 animate-pulse' : 'bg-gray-600'
                  }`} />
                  <span className="text-xs font-mono text-gray-400">
                    {isCameraActive ? 'SYSTEM_ACTIVE' : 'SYSTEM_STANDBY'}
                  </span>
                </div>

                {/* Stop Button */}
                {isCameraActive && (
                  <button
                    onClick={handleStopAnalysis}
                    className="px-4 py-1.5 rounded-lg bg-red-500/10 border border-red-500/50 text-red-400 text-xs font-mono hover:bg-red-500/20 hover:border-red-500 transition-all flex items-center gap-2"
                  >
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                      <rect x="6" y="6" width="12" height="12" rx="1" />
                    </svg>
                    STOP_ANALYSIS
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* Two Column Layout - Equal Height */}
          <div className="grid lg:grid-cols-2 gap-4 mb-4 items-start">
            {/* Left: Camera */}
            <div className="h-full">
              <Camera
                ref={cameraRef}
                isActive={isCameraActive}
                onReady={handleCameraReady}
                onError={(error) => console.error("Camera error:", error)}
              />
            </div>

            {/* Right: Emotion Display */}
            <div className="h-full">
              <EmotionDisplay
                emotionData={emotionData}
                analysisState={analysisState}
              />
            </div>
          </div>

          {/* Bottom: Timeline Chart */}
          <div>
            <EmotionChart history={emotionHistory} maxDataPoints={60} />
          </div>

          {/* Footer */}
          <footer className="mt-6 text-center">
            <div className="flex items-center justify-center gap-6 text-xs text-gray-600">
              <span className="font-mono">PRIVACY_MODE: MAXIMUM</span>
              <span>•</span>
              <span>No video storage</span>
              <span>•</span>
              <span>Real-time processing only</span>
            </div>
            <p className="text-[10px] text-gray-700 mt-2 font-mono">
              Emotion estimation based on facial expressions. Not a reading of feelings.
            </p>
          </footer>
        </div>
      )}
    </main>
  );
}
