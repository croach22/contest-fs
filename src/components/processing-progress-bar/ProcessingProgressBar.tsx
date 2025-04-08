"use client";

import React, { useEffect, useState } from "react";
import { Icon } from "@iconify/react";

type Props = {
  isProcessing: boolean;
  onComplete?: () => void;
};

const ProcessingProgressBar: React.FC<Props> = ({
  isProcessing,
  onComplete,
}) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!isProcessing) return;

    let frame: number;
    const startTime = Date.now();

    const updateProgress = () => {
      const elapsed = (Date.now() - startTime) / 1000; // in seconds
      const simulatedProgress = 100 * (1 - Math.exp(-elapsed / 5)); // exponential growth
      const clampedProgress = Math.min(simulatedProgress, 99.5); // never reach 100%

      setProgress(clampedProgress);

      if (clampedProgress < 99.5) {
        frame = requestAnimationFrame(updateProgress);
      } else {
        if (onComplete) onComplete();
      }
    };

    frame = requestAnimationFrame(updateProgress);

    return () => cancelAnimationFrame(frame);
  }, [isProcessing, onComplete]);

  if (!isProcessing) return null;

  return (
    <div className="fixed right-4 bottom-20 bg-[#1a1918] w-full max-w-[440px] rounded-2xl border border-solid border-[#ffffff24] overflow-hidden z-[99999]">
      <div className="p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-white text-base">Processing</span>
          <Icon
            icon="uiw:loading"
            className="animate-spin text-white"
            width={20}
            height={20}
          />
        </div>
        <div className="w-full bg-gray-700 h-2 rounded-full overflow-hidden">
          <div
            className="bg-[#2a2f72] h-full transition-all duration-200 ease-out"
            style={{ width: `${progress.toFixed(2)}%` }}
          />
        </div>
      </div>
    </div>
  );
};

export default ProcessingProgressBar;
