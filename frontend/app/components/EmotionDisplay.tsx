/**
 * EmotionDisplay Component
 *
 * Displays the current estimated emotion with confidence bar and emoji.
 * Security/analysis themed design with data visualization.
 */

"use client";

import React from "react";
import type { EmotionLabel, EmotionResponse } from "../lib/types";
import {
  getEmotionDisplayName,
  getEmotionEmoji,
  getEmotionColor,
  formatConfidence,
  getConfidenceColor,
} from "../lib/emotionMetadata";

interface EmotionDisplayProps {
  emotionData: EmotionResponse | null;
  analysisState: "idle" | "initializing" | "analyzing" | "ready";
}

export default function EmotionDisplay({
  emotionData,
  analysisState,
}: EmotionDisplayProps) {
  const isLoading = analysisState === "initializing" || analysisState === "analyzing";

  return (
    <div className="bg-gray-900 border border-gray-700 rounded-2xl overflow-hidden w-full flex flex-col" style={{ aspectRatio: '16/9' }}>
      {/* Header with loading indicator */}
      <div className="px-5 py-3 border-b border-gray-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {isLoading ? (
            <>
              <div className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse" />
              <h3 className="text-sm font-semibold text-gray-300">ANALYSIS IN PROGRESS</h3>
            </>
          ) : (
            <>
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <h3 className="text-sm font-semibold text-gray-300">ANALYSIS RESULTS</h3>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isLoading && (
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-[10px] font-mono text-cyan-400">PROCESSING</span>
            </div>
          )}
          <div className="text-[10px] font-mono text-gray-500">
            {isLoading ? "STATUS_ACTIVE" : "LIVE_FEED"}
          </div>
        </div>
      </div>

      {/* Main Content - Full Width Emotion Analysis */}
      <div className="flex-1 p-5 overflow-hidden flex flex-col">
          {isLoading && !emotionData ? (
            // Loading State for Emotion
            <div className="w-full flex flex-col items-center justify-center py-6">
              <div className="relative mb-4">
                <div className="w-16 h-16 rounded-xl bg-gray-800 border border-cyan-500/30 flex items-center justify-center">
                  <svg className="w-8 h-8 text-cyan-400 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
              </div>
              <p className="text-gray-500 text-sm">Analyzing Expressions</p>
              <p className="text-gray-700 text-xs font-mono mt-1">CALIBRATING...</p>
            </div>
          ) : (
            // Emotion Data Display
            <>
              <div className="mb-4 max-h-[240px] overflow-y-auto">
                <p className="text-[10px] font-mono text-cyan-400 mb-3">DETECTED_EMOTION</p>
                {emotionData ? (
                  <>
                    <div className="flex items-center gap-3 mb-3">
                      {/* Emoji Badge */}
                      <div
                        className="w-16 h-16 rounded-xl flex items-center justify-center text-3xl border-2 relative overflow-hidden flex-shrink-0"
                        style={{ borderColor: getEmotionColor(emotionData.emotion) }}
                      >
                        <div className="absolute inset-0 opacity-20" style={{ backgroundColor: getEmotionColor(emotionData.emotion) }} />
                        {getEmotionEmoji(emotionData.emotion)}
                      </div>

                      {/* Emotion Name */}
                      <div className="flex-1 min-w-0">
                        <h2 className="text-2xl font-bold text-white truncate">
                          {getEmotionDisplayName(emotionData.emotion)}
                        </h2>
                      </div>
                    </div>

                    {/* Confidence Bar */}
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-gray-800 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${emotionData.confidence * 100}%`,
                            backgroundColor: getConfidenceColor(emotionData.confidence),
                          }}
                        />
                      </div>
                      <span className="text-xs font-mono" style={{ color: getConfidenceColor(emotionData.confidence) }}>
                        {formatConfidence(emotionData.confidence)}
                      </span>
                    </div>

                    {/* All Emotions Grid - Compact */}
                    <div>
                      <p className="text-[10px] font-mono text-gray-500 mb-2">EMOTION_DISTRIBUTION</p>
                    <div className="grid grid-cols-7 gap-1">
                      {Object.entries(emotionData.all_emotions)
                        .map(([label, score]) => (
                          <EmotionBarMini
                            key={label}
                            label={label as EmotionLabel}
                            score={score}
                            isDominant={label === emotionData.emotion}
                          />
                        ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="w-full flex flex-col items-center justify-center py-6">
                    <svg className="w-12 h-12 text-gray-700 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    <p className="text-gray-600 text-xs">Waiting for analysis...</p>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Processing Time */}
          {emotionData?.processing_time_ms && (
            <div className="mt-auto pt-3 border-t border-gray-800">
              <div className="flex items-center justify-between text-[10px] font-mono text-gray-600">
                <span>PROCESSING_TIME</span>
                <span>{emotionData.processing_time_ms}ms</span>
              </div>
            </div>
          )}
        </div>
      </div>
  );
}

/**
 * Mini EmotionBar Component
 */
interface EmotionBarMiniProps {
  label: EmotionLabel;
  score: number;
  isDominant: boolean;
}

function EmotionBarMini({ label, score, isDominant }: EmotionBarMiniProps) {
  const percentage = Math.round(score * 100);

  return (
    <div
      className={`p-1.5 rounded border transition-all ${
        isDominant
          ? 'bg-cyan-500/10 border-cyan-500/50'
          : 'bg-gray-800/50 border-gray-700'
      }`}
    >
      <div className="text-base mb-0.5 text-center">{getEmotionEmoji(label)}</div>
      <div className="h-4 bg-gray-900 rounded overflow-hidden mb-0.5 relative">
        <div
          className="absolute bottom-0 left-0 right-0 transition-all duration-500"
          style={{
            height: `${percentage}%`,
            backgroundColor: isDominant ? getEmotionColor(label) : '#4B5563',
          }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`text-[8px] font-mono ${isDominant ? 'text-white' : 'text-gray-500'}`}>
            {percentage}%
          </span>
        </div>
      </div>
      <p className={`text-[8px] text-center truncate font-medium leading-tight ${
        isDominant ? 'text-cyan-400' : 'text-gray-600'
      }`}>
        {label.toUpperCase()}
      </p>
    </div>
  );
}
