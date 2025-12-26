/**
 * ConsentModal Component
 *
 * Mandatory consent modal before enabling camera access.
 * Privacy-focused, security-themed design.
 */

"use client";

import React, { useState } from "react";

interface ConsentModalProps {
  onAccept: () => void;
  onDecline: () => void;
}

export default function ConsentModal({ onAccept, onDecline }: ConsentModalProps) {
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
        </svg>
      ),
      title: "Facial Expression Analysis",
      description: "We analyze facial expressions to estimate emotional states"
    },
    {
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      ),
      title: "No Video Recording",
      description: "Video is never recorded or stored. Real-time processing only"
    },
    {
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
        </svg>
      ),
      title: "Privacy Protected",
      description: "No biometric identification. Data exists in memory only"
    }
  ];

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onAccept();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden">
        {/* Header with scan line effect */}
        <div className="relative bg-gradient-to-r from-cyan-500/20 via-blue-500/20 to-purple-500/20 px-6 py-4 border-b border-gray-700">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-cyan-500/10 to-transparent animate-pulse" />
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-900" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">System Access Request</h2>
              <p className="text-xs text-cyan-400 font-mono">SECURE_SESSION_INIT</p>
            </div>
          </div>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center gap-2 px-6 py-4 border-b border-gray-800">
          {steps.map((_, idx) => (
            <React.Fragment key={idx}>
              <div className={`h-1 rounded-full transition-all duration-300 ${
                idx <= currentStep ? 'bg-cyan-500 w-8' : 'bg-gray-700 w-4'
              }`} />
            </React.Fragment>
          ))}
        </div>

        {/* Content */}
        <div className="px-6 py-6">
          {/* Current Step */}
          <div className="flex items-start gap-4 mb-6">
            <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              {steps[currentStep].icon}
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-white mb-1">{steps[currentStep].title}</h3>
              <p className="text-sm text-gray-400">{steps[currentStep].description}</p>
            </div>
          </div>

          {/* All Steps Overview (compact) */}
          <div className="grid grid-cols-3 gap-2 mb-6">
            {steps.map((step, idx) => (
              <div
                key={idx}
                className={`p-2 rounded-lg text-center transition-all ${
                  idx === currentStep
                    ? 'bg-cyan-500/20 border border-cyan-500/50'
                    : idx < currentStep
                    ? 'bg-green-500/10 border border-green-500/30'
                    : 'bg-gray-800/50 border border-gray-700'
                }`}
              >
                <div className={`text-xs mb-1 ${
                  idx === currentStep ? 'text-cyan-400' : idx < currentStep ? 'text-green-400' : 'text-gray-500'
                }`}>
                  {idx < currentStep ? '✓' : `0${idx + 1}`}
                </div>
                <div className="text-[10px] text-gray-400 truncate">{step.title}</div>
              </div>
            ))}
          </div>

          {/* Disclaimer */}
          <div className="p-3 rounded-lg bg-yellow-500/5 border border-yellow-500/20">
            <p className="text-xs text-yellow-400/80 text-center">
              ⚠ This estimates emotions from facial expressions. Not a reading of feelings or mental state.
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex gap-3 px-6 py-4 border-t border-gray-800 bg-gray-900/50">
          <button
            onClick={onDecline}
            className="px-4 py-2.5 rounded-lg border border-gray-600 text-gray-400 text-sm font-medium hover:bg-gray-800 hover:text-white transition-all"
          >
            Deny
          </button>
          <button
            onClick={nextStep}
            className="flex-1 px-4 py-2.5 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 text-white text-sm font-semibold hover:from-cyan-500 hover:to-blue-500 transition-all shadow-lg shadow-cyan-500/25"
          >
            {currentStep < steps.length - 1 ? 'Continue' : 'Authorize Access'}
          </button>
        </div>
      </div>
    </div>
  );
}
