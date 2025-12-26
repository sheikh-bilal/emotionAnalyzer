/**
 * UserProfile Component
 *
 * Displays detected user information with security/analysis themed design.
 * Shows avatar, name, age, gender, address, and phone details.
 */

"use client";

import React from "react";
import type { UserProfile, UserDetectionStatus } from "../lib/types";

interface UserProfileProps {
  profile: UserProfile | null;
  detectionStatus: UserDetectionStatus;
}

// Demo user data for testing
export const DEMO_USER: UserProfile = {
  id: "demo-user-001",
  name: "John Anderson",
  age: 27,
  gender: "Male",
  address: "1234 Tech Boulevard, San Francisco, CA",
  phone: "+1 (555) 123-4567",
  lastSeen: Date.now(),
};

export default function UserProfile({
  profile,
  detectionStatus,
}: UserProfileProps) {
  // Detecting state - show scanning animation
  if (detectionStatus === "detecting") {
    return (
      <div className="w-full flex flex-col items-center justify-center py-6">
        {/* Scanning animation */}
        <div className="relative mb-4">
          <div className="w-20 h-20 rounded-full border-2 border-cyan-500/30 flex items-center justify-center">
            <div className="w-16 h-16 rounded-full border border-cyan-500/50 flex items-center justify-center animate-pulse">
              <div className="w-12 h-12 rounded-full bg-cyan-500/20 flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-cyan-400 animate-spin"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                  />
                </svg>
              </div>
            </div>
          </div>
          {/* Orbiting dots */}
          <div
            className="absolute inset-0 animate-spin"
            style={{ animationDuration: "2s" }}
          >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 w-2 h-2 bg-cyan-400 rounded-full" />
          </div>
        </div>
        <p className="text-cyan-400 font-mono text-sm">IDENTIFYING USER...</p>
        <p className="text-gray-600 text-xs font-mono mt-1">
          SCANNING FACIAL FEATURES
        </p>
      </div>
    );
  }

  // Not identified state
  if (
    detectionStatus === "not_found" ||
    detectionStatus === "unknown" ||
    !profile
  ) {
    return (
      <div className="w-full flex flex-col items-center justify-center py-6">
        <div className="w-16 h-16 rounded-xl bg-gray-800 border border-gray-700 flex items-center justify-center mb-3">
          <svg
            className="w-8 h-8 text-gray-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <p className="text-gray-500 text-sm">User Not Recognized</p>
        <p className="text-gray-700 text-xs font-mono mt-1">
          NO_MATCH_IN_DATABASE
        </p>
      </div>
    );
  }

  // Identified - show user profile
  return (
    <div className="w-full">
      {/* Profile Header */}
      <div className="flex items-center gap-4 mb-4 pb-4 border-b border-gray-800">
        {/* Avatar */}
        <div className="relative">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center overflow-hidden">
            {profile.avatar ? (
              <img
                src={profile.avatar}
                alt={profile.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-lg font-bold text-white">
                {profile.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </span>
            )}
          </div>
          {/* Verified badge */}
          <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-gray-900 flex items-center justify-center">
            <svg
              className="w-2.5 h-2.5 text-white"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                clipRule="evenodd"
              />
            </svg>
          </div>
        </div>

        {/* Name & Status */}
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-white truncate">
            {profile.name}
          </h3>
          <div className="flex items-center gap-1.5 mt-1">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <span className="text-[10px] font-mono text-green-400">IDENTIFIED</span>
          </div>
        </div>
      </div>

      {/* User Details Grid */}
      <div className="grid grid-cols-2 gap-2">
        {/* Age */}
        <div className="bg-gray-800/50 rounded-lg p-2 border border-gray-700">
          <div className="flex items-center gap-1.5 mb-1">
            <svg
              className="w-3 h-3 text-cyan-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <span className="text-[8px] font-mono text-gray-500">AGE</span>
          </div>
          <p className="text-white text-xs">{profile.age}</p>
        </div>

        {/* Gender */}
        <div className="bg-gray-800/50 rounded-lg p-2 border border-gray-700">
          <div className="flex items-center gap-1.5 mb-1">
            <svg
              className="w-3 h-3 text-cyan-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
            <span className="text-[8px] font-mono text-gray-500">GENDER</span>
          </div>
          <p className="text-white text-xs">{profile.gender}</p>
        </div>

        {/* Phone - Full width */}
        <div className="col-span-2 bg-gray-800/50 rounded-lg p-2 border border-gray-700">
          <div className="flex items-center gap-1.5 mb-1">
            <svg
              className="w-3 h-3 text-cyan-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
              />
            </svg>
            <span className="text-[8px] font-mono text-gray-500">PHONE</span>
          </div>
          <p className="text-white text-xs truncate">{profile.phone}</p>
        </div>

        {/* Address - Full width */}
        <div className="col-span-2 bg-gray-800/50 rounded-lg p-2 border border-gray-700">
          <div className="flex items-center gap-1.5 mb-1">
            <svg
              className="w-3 h-3 text-cyan-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            <span className="text-[8px] font-mono text-gray-500">ADDRESS</span>
          </div>
          <p className="text-white text-xs truncate">
            {profile.address}
          </p>
        </div>
      </div>

      {/* Last Seen */}
      {profile.lastSeen && (
        <div className="mt-3 pt-3 border-t border-gray-800">
          <p className="text-[10px] font-mono text-gray-600">
            LAST_SEEN: {new Date(profile.lastSeen).toLocaleTimeString()}
          </p>
        </div>
      )}
    </div>
  );
}
