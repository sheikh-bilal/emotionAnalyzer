/**
 * Image Result Modal
 *
 * Displays emotion analysis results for uploaded image with fancy UI.
 * Shows the image, emotion cards, and reasoning.
 */

"use client";

import React from "react";
import type { EmotionLabel, EmotionResponse } from "../lib/types";
import {
  getEmotionDisplayName,
  getEmotionEmoji,
  getEmotionColor,
  formatConfidence,
} from "../lib/emotionMetadata";

interface ImageResultProps {
  imageData: string;
  emotionData: EmotionResponse;
  onClose: () => void;
}

// Emotion reasoning descriptions
const EMOTION_REASONS: Record<EmotionLabel, string> = {
  happy: "Strong positive indicators detected: upturned mouth corners, visible crow's feet around eyes, raised cheeks.",
  sad: "Melancholy features identified: downturned mouth, drooping eyelids, inner eyebrow raiser.",
  angry: "Aggressive expression markers: furrowed brows, lowered eyelids, pressed lips, tense facial muscles.",
  fear: "Apprehension signals: widened eyes, raised eyebrows, stretched mouth, tense forehead.",
  surprise: "Shock indicators: arched eyebrows, widened eyes, open mouth, dropped jaw.",
  disgust: "Repulsion cues: wrinkled nose, upper lip raised, squinted eyes, brow corrugator.",
  neutral: "Baseline expression: relaxed facial muscles, balanced features, no strong emotional indicators.",
};

export default function ImageResult({ imageData, emotionData, onClose }: ImageResultProps) {
  const dominantEmotion = emotionData.emotion as EmotionLabel;
  const emotionColor = getEmotionColor(dominantEmotion);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/90 backdrop-blur-md" />

      {/* Modal */}
      <div className="relative w-full max-w-4xl bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl my-8 overflow-hidden">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-gray-800/80 hover:bg-gray-700 transition-colors backdrop-blur-sm"
        >
          <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="grid md:grid-cols-5 gap-0">
          {/* Left: Image */}
          <div className="md:col-span-3 relative bg-gradient-to-br from-gray-800 to-gray-900 p-6 flex flex-col items-center rounded-bl-2xl">
            <div className="relative w-full">
              {/* Glow Effect */}
              <div
                className="absolute inset-0 blur-3xl opacity-30 rounded-2xl"
                style={{ backgroundColor: emotionColor }}
              />
              {/* Image */}
              <img
                src={imageData}
                alt="Analyzed face"
                className="relative w-full max-w-sm mx-auto rounded-xl border-2 shadow-2xl"
                style={{ borderColor: emotionColor }}
              />
            </div>

            {/* Reasoning Box */}
            <div className="mt-6 w-full max-w-sm mx-auto p-4 rounded-xl bg-gray-800/50 border border-gray-700">
              <p className="text-[10px] font-mono text-gray-500 mb-2">ANALYSIS_REASONING</p>
              <p className="text-sm text-gray-300 leading-relaxed">
                {EMOTION_REASONS[dominantEmotion]}
              </p>
            </div>

            {/* Action Button */}
            <button
              onClick={onClose}
              className="mt-6 px-8 py-3 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold transition-all flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Analyze Another Image
            </button>
          </div>

          {/* Right: Results */}
          <div className="md:col-span-2 p-6 flex flex-col max-h-[500px] overflow-y-auto rounded-br-2xl">
            {/* Main Emotion Display */}
            <div className="mb-5 text-center">
              <div
                className="inline-flex items-center justify-center w-20 h-20 rounded-2xl border-4 mb-3 relative overflow-hidden"
                style={{ borderColor: emotionColor }}
              >
                <div className="absolute inset-0 opacity-20" style={{ backgroundColor: emotionColor }} />
                <span className="relative text-4xl">{getEmotionEmoji(dominantEmotion)}</span>
              </div>
              <h2 className="text-2xl font-bold text-white mb-1">
                {getEmotionDisplayName(dominantEmotion)}
              </h2>
              <div className="flex items-center justify-center gap-2">
                <div className="w-16 h-2 bg-gray-800 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${emotionData.confidence * 100}%`,
                      backgroundColor: emotionColor,
                    }}
                  />
                </div>
                <span className="text-sm font-mono" style={{ color: emotionColor }}>
                  {formatConfidence(emotionData.confidence)}
                </span>
              </div>
            </div>

            {/* All Emotions Grid */}
            <div className="flex-1">
              <p className="text-[10px] font-mono text-gray-500 mb-3">EMOTION_BREAKDOWN</p>
              <div className="grid grid-cols-4 gap-2">
                {Object.entries(emotionData.all_emotions).map(([label, score]) => {
                  const isDominant = label === dominantEmotion;
                  const percentage = Math.round(score * 100);

                  return (
                    <div
                      key={label}
                      className={`p-2 rounded-lg border transition-all ${
                        isDominant
                          ? "bg-opacity-20 border-opacity-50"
                          : "bg-gray-800/50 border-gray-700"
                      }`}
                      style={isDominant ? {
                        backgroundColor: `${emotionColor}20`,
                        borderColor: `${emotionColor}80`,
                      } : {}}
                    >
                      <div className="text-xl mb-1 text-center">
                        {getEmotionEmoji(label as EmotionLabel)}
                      </div>
                      <div className="h-1.5 bg-gray-900 rounded-full overflow-hidden mb-1">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${percentage}%`,
                            backgroundColor: isDominant ? emotionColor : "#4B5563",
                          }}
                        />
                      </div>
                      <p className={`text-[8px] font-bold text-center uppercase leading-tight ${
                        isDominant ? "text-white" : "text-gray-500"
                      }`}>
                        {label}
                      </p>
                      <p className={`text-[9px] font-mono text-center ${
                        isDominant ? "text-white" : "text-gray-600"
                      }`}>
                        {percentage}%
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
