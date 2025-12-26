/**
 * Emotion Metadata Constants
 *
 * Display names, emojis, colors, and descriptions for each emotion.
 */

import type { EmotionLabel, EmotionMetadata } from "./types";

/**
 * Get display name for an emotion label
 */
export function getEmotionDisplayName(emotion: EmotionLabel): string {
  const names: Record<EmotionLabel, string> = {
    happy: "Happy",
    neutral: "Neutral",
    sad: "Sad",
    angry: "Angry",
    fear: "Fearful",
    surprise: "Surprised",
    disgust: "Disgusted",
  };
  return names[emotion] || emotion;
}

/**
 * Get emoji for an emotion label
 */
export function getEmotionEmoji(emotion: EmotionLabel): string {
  const emojis: Record<EmotionLabel, string> = {
    happy: "😊",
    neutral: "😐",
    sad: "😢",
    angry: "😠",
    fear: "😨",
    surprise: "😲",
    disgust: "🤢",
  };
  return emojis[emotion] || "🙂";
}

/**
 * Get color for an emotion label (for UI elements)
 */
export function getEmotionColor(emotion: EmotionLabel): string {
  const colors: Record<EmotionLabel, string> = {
    happy: "#FFD93D",      // Yellow
    neutral: "#A0A0A0",    // Gray
    sad: "#6B9BD1",        // Blue
    angry: "#FF6B6B",      // Red
    fear: "#9B59B6",       // Purple
    surprise: "#F39C12",   // Orange
    disgust: "#27AE60",    // Green
  };
  return colors[emotion] || "#A0A0A0";
}

/**
 * Get description for an emotion label
 */
export function getEmotionDescription(emotion: EmotionLabel): string {
  const descriptions: Record<EmotionLabel, string> = {
    happy: "Facial expressions indicating joy or contentment",
    neutral: "Relaxed, resting facial expression",
    sad: "Facial expressions indicating sadness or sorrow",
    angry: "Facial expressions indicating anger or frustration",
    fear: "Facial expressions indicating fear or anxiety",
    surprise: "Facial expressions indicating surprise or shock",
    disgust: "Facial expressions indicating disgust or aversion",
  };
  return descriptions[emotion] || "";
}

/**
 * Get complete metadata for an emotion
 */
export function getEmotionMetadata(emotion: EmotionLabel): EmotionMetadata {
  return {
    label: emotion,
    displayName: getEmotionDisplayName(emotion),
    emoji: getEmotionEmoji(emotion),
    color: getEmotionColor(emotion),
    description: getEmotionDescription(emotion),
  };
}

/**
 * Get all emotion labels
 */
export function getAllEmotionLabels(): EmotionLabel[] {
  return ["happy", "neutral", "sad", "angry", "fear", "surprise", "disgust"];
}

/**
 * Format confidence as percentage
 */
export function formatConfidence(confidence: number): string {
  return `${Math.round(confidence * 100)}%`;
}

/**
 * Get confidence level category
 */
export function getConfidenceLevel(confidence: number): "low" | "medium" | "high" {
  if (confidence >= 0.7) return "high";
  if (confidence >= 0.5) return "medium";
  return "low";
}

/**
 * Get confidence color
 */
export function getConfidenceColor(confidence: number): string {
  const level = getConfidenceLevel(confidence);
  switch (level) {
    case "high":
      return "#22c55e"; // Green
    case "medium":
      return "#f59e0b"; // Amber
    case "low":
      return "#ef4444"; // Red
  }
}
