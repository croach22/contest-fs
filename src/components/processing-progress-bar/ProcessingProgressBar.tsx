"use client";
import React from "react";

interface ProcessingProgressBarProps {
  progress: number;
}

export default function ProcessingProgressBar({
  progress,
}: ProcessingProgressBarProps) {
  return (
    <div className="w-full px-4 py-2 bg-neutral-900 border-t border-neutral-700">
      <div className="text-white font-semibold mb-1">Processing</div>
      <div className="w-full bg-neutral-700 rounded-full h-2">
        <div
          className="bg-green-500 h-2 rounded-full transition-all duration-500 ease-in-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
