import { Confidence } from "@/enums/confidence";
import { cn } from "@/lib/utils";
import React from "react";

interface ConfidenceTagProps {
  confidence: Confidence;
  className?: string;
}

function ConfidenceTag({
  confidence,
  className,
}: Readonly<ConfidenceTagProps>) {
  const getTagColor = () => {
    switch (confidence) {
      case "high":
        return "border-lime text-lime";
      case "medium":
        return "border-yellow text-yellow";
      case "low":
        return "border-pink text-pink";
    }
  };
  return (
    <span
      className={cn(
        "px-2 rounded-full text-xs font-bold border",
        getTagColor(),
        className,
      )}
    >
      <span className="capitalize">{confidence}</span>{" "}
      <span className="hidden xl:inline">match</span>
    </span>
  );
}

export default ConfidenceTag;
