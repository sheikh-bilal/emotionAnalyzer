/**
 * EmotionChart Component
 *
 * Displays emotion timeline chart showing the last 30-60 seconds of emotion history.
 * Security/analysis themed design with data visualization.
 */

"use client";

import React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { EmotionLabel, EmotionHistoryEntry } from "../lib/types";
import { getEmotionColor, getEmotionDisplayName } from "../lib/emotionMetadata";

interface EmotionChartProps {
  history: EmotionHistoryEntry[];
  maxDataPoints?: number;
}

// Emotions to display on chart (all 7 emotions)
const CHART_EMOTIONS: EmotionLabel[] = ["happy", "neutral", "sad", "angry", "fear", "surprise", "disgust"];

export default function EmotionChart({ history, maxDataPoints = 60 }: EmotionChartProps) {
  // Format data for chart
  const chartData = React.useMemo(() => {
    const slicedHistory = history.slice(-maxDataPoints);

    return slicedHistory.map((entry, index) => {
      const data: any = {
        time: index + 1,
        timestamp: entry.timestamp,
      };

      CHART_EMOTIONS.forEach((emotion) => {
        data[emotion] = entry.all_emotions[emotion] || 0;
      });

      return data;
    });
  }, [history, maxDataPoints]);

  // Custom tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;

    return (
      <div className="bg-gray-900 border border-gray-700 p-3 rounded-lg shadow-xl">
        <p className="text-[10px] font-mono text-gray-500 mb-2">
          T-{payload[0].payload.time}s
        </p>
        {payload.map((entry: any) => (
          <div key={entry.name} className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="text-xs text-gray-300">{getEmotionDisplayName(entry.name)}: {Math.round(entry.value * 100)}%</span>
          </div>
        ))}
      </div>
    );
  };

  // Empty state
  if (chartData.length < 2) {
    return (
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6">
        {/* Header */}
        <div className="px-5 py-3 border-b border-gray-800 flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-gray-600" />
            <h3 className="text-sm font-semibold text-gray-300">TIMELINE</h3>
          </div>
          <div className="text-[10px] font-mono text-gray-500">NO_DATA</div>
        </div>

        <div className="flex flex-col items-center justify-center py-12">
          <svg
            className="w-16 h-16 text-gray-700 mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"
            />
          </svg>
          <p className="text-gray-600 text-sm">Awaiting emotion data...</p>
          <p className="text-gray-700 text-xs font-mono mt-2">INITIALIZING_STREAM</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-900 border border-gray-700 rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3 border-b border-gray-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
          <h3 className="text-sm font-semibold text-gray-300">EMOTION_TIMELINE</h3>
        </div>
        <div className="text-[10px] font-mono text-gray-500">LAST_{chartData.length}s</div>
      </div>

      {/* Chart */}
      <div className="p-6">
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 40, right: 10, left: 0, bottom: 35 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
              <XAxis
                dataKey="time"
                stroke="#6B7280"
                tick={{ fill: "#9CA3AF", fontSize: 10 }}
                label={{ value: "Time (seconds ago)", position: "insideBottom", offset: -8, fill: "#6B7280", fontSize: 10 }}
              />
              <YAxis
                stroke="#6B7280"
                tick={{ fill: "#9CA3AF", fontSize: 10 }}
                tickFormatter={(value) => `${Math.round(value * 100)}%`}
                domain={[0, 1]}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: 10, paddingTop: "10px" }}
                iconType="circle"
                verticalAlign="top"
                height={36}
              />

              {/* Lines for each emotion */}
              {CHART_EMOTIONS.map((emotion) => (
                <Line
                  key={emotion}
                  type="monotone"
                  dataKey={emotion}
                  name={getEmotionDisplayName(emotion)}
                  stroke={getEmotionColor(emotion)}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                  connectNulls={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Footer */}
      <div className="px-6 py-3 border-t border-gray-800">
        <div className="flex items-center justify-between text-[10px] font-mono text-gray-600">
          <span>REALTIME_ANALYSIS</span>
          <span>SAMPLE_RATE: 1Hz</span>
        </div>
      </div>
    </div>
  );
}
