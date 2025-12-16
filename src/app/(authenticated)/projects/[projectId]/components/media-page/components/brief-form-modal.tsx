"use client";
import { Brief } from "@/types/brief";
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import briefService from "@/services/brief.service";

export interface BriefFormModalProps {
  projectId: number;
  existingBrief?: Brief | null;
  onSubmit: (briefData: Partial<Brief>) => Promise<void>;
  onClose?: () => void;
}

const VIDEO_TYPE_OPTIONS = [
  { value: "cooking", label: "Cooking" },
  { value: "vlog", label: "Vlog/Day In The Life" },
  { value: "talking-head", label: "Talking Head" },
  { value: "custom", label: "Custom" },
];

export function BriefFormModal({
  projectId,
  existingBrief,
  onSubmit,
  onClose,
}: BriefFormModalProps) {
  const [currentScreen, setCurrentScreen] = useState<"form" | "prompt">(
    existingBrief?.submitted ? "prompt" : "form",
  );
  const [videoType, setVideoType] = useState(
    existingBrief?.video_type || "cooking",
  );
  const [cutStyle, setCutStyle] = useState<"rough" | "final">(
    (existingBrief?.cut_style as "rough" | "final") || "rough",
  );
  const [targetDuration, setTargetDuration] = useState(
    existingBrief?.target_duration || 60,
  );
  const [pacing, setPacing] = useState(existingBrief?.pacing || 1.0);
  const [additionalInstructions, setAdditionalInstructions] = useState(
    existingBrief?.additional_instructions || "",
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [displayedPrompt, setDisplayedPrompt] = useState(
    existingBrief?.user_prompt || "",
  );
  const [editablePrompt, setEditablePrompt] = useState(
    existingBrief?.user_prompt || "",
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCutStyleChange = (style: "rough" | "final") => {
    setCutStyle(style);
    setPacing(style === "rough" ? 1.0 : 0.5);
  };

  const formatDuration = (seconds: number) => {
    if (seconds < 60) {
      return `${seconds}s`;
    }
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    if (remainingSeconds === 0) {
      return `${minutes}m`;
    }
    return `${minutes}m ${remainingSeconds}s`;
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentScreen("prompt");
    setIsGenerating(true);
    setDisplayedPrompt("");

    const briefData: Brief = {
      id: "",
      project_id: projectId,
      video_type: videoType,
      cut_style: cutStyle,
      target_duration: targetDuration,
      pacing: pacing,
      additional_instructions: additionalInstructions,
      user_prompt: "",
      submitted: false,
      created_time: new Date().toISOString(),
      modified_time: new Date().toISOString(),
    };

    try {
      let streamedContent = "";
      await briefService.generateBrief(briefData, {
        onMessage: (message: string) => {
          streamedContent += message;
          setDisplayedPrompt(streamedContent);
        },
        onError: (error: string) => {
          console.error("Error generating brief:", error);
          setIsGenerating(false);
        },
        onComplete: () => {
          setIsGenerating(false);
          setEditablePrompt(streamedContent);
        },
      });
    } catch (error) {
      console.error("Failed to generate brief:", error);
      setIsGenerating(false);
    }
  };

  const handlePromptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onSubmit({
        video_type: videoType,
        cut_style: cutStyle,
        target_duration: targetDuration,
        pacing: pacing,
        additional_instructions: additionalInstructions,
        user_prompt: editablePrompt,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    setCurrentScreen("form");
    setDisplayedPrompt("");
    setEditablePrompt("");
    setIsGenerating(false);
  };

  // Render second screen (prompt editing)
  if (currentScreen === "prompt") {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
        <div className="bg-neutral-900 rounded-lg p-8 max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-neutral-800 relative">
          {onClose && (
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-neutral-400 hover:text-white transition-colors"
              aria-label="Close"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          )}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-white">
                AI Generated Prompt
              </h2>
              <p className="text-neutral-400 text-sm mt-1">
                Review and edit the generated brief below
              </p>
            </div>
            <button
              onClick={handleBack}
              className="text-sm text-neutral-400 hover:text-white transition-colors"
            >
              ← Back
            </button>
          </div>

          {isGenerating ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-white mb-4">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                <span className="text-sm">Generating prompt...</span>
              </div>
              <div className="w-full p-4 border border-neutral-700 rounded-lg bg-neutral-800 min-h-[300px] whitespace-pre-wrap text-white">
                {displayedPrompt}
              </div>
            </div>
          ) : (
            <form onSubmit={handlePromptSubmit} className="space-y-4">
              <div>
                <Label htmlFor="editPrompt" className="text-white mb-2 block">
                  Edit your prompt below:
                </Label>
                <textarea
                  id="editPrompt"
                  value={editablePrompt}
                  onChange={(e) => setEditablePrompt(e.target.value)}
                  rows={16}
                  className="w-full px-4 py-3 bg-neutral-800 border border-neutral-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-white resize-none"
                />
              </div>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-white text-black hover:bg-neutral-200 rounded-full"
              >
                {isSubmitting ? "Submitting..." : "Submit"}
              </Button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // Render first screen (form)
  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
      <div className="bg-neutral-900 rounded-lg px-8 py-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-neutral-800 relative">
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-neutral-400 hover:text-white transition-colors"
            aria-label="Close"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        )}
        <div className="mb-3">
          <h2 className="text-2xl font-bold text-white">Video Brief</h2>
          <p className="text-neutral-400 text-sm mt-1">
            Tell us about your video to help us create the perfect edit
          </p>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-5">
          {/* Video Type Dropdown */}
          <div className="space-y-2">
            <Label htmlFor="videoType" className="text-white">
              Video Type
            </Label>
            <Select value={videoType} onValueChange={setVideoType} required>
              <SelectTrigger
                id="videoType"
                className="bg-neutral-800 border-neutral-700 text-white data-[placeholder]:text-white"
              >
                <SelectValue placeholder="Select video type..." />
              </SelectTrigger>
              <SelectContent className="bg-neutral-800 border-neutral-700 text-white">
                {VIDEO_TYPE_OPTIONS.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className="focus:bg-neutral-700 focus:text-white"
                  >
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Cut Style Toggle */}
          <div>
            <Label className="text-white block mb-3">Cut Style</Label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => handleCutStyleChange("rough")}
                className={`px-4 py-4 rounded-lg border-2 transition-all text-left ${
                  cutStyle === "rough"
                    ? "border-white bg-neutral-800"
                    : "border-neutral-700 bg-neutral-800/50 hover:border-neutral-600"
                }`}
              >
                <div
                  className={`font-medium ${cutStyle === "rough" ? "text-white" : "text-neutral-400"}`}
                >
                  Rough Cut (recommended)
                </div>
                <p className="mt-1 text-sm text-neutral-500">
                  Slower pacing with more creative control. Includes all key
                  actions with room to trim later.
                </p>
              </button>
              <button
                type="button"
                onClick={() => handleCutStyleChange("final")}
                className={`px-4 py-4 rounded-lg border-2 transition-all text-left ${
                  cutStyle === "final"
                    ? "border-white bg-neutral-800"
                    : "border-neutral-700 bg-neutral-800/50 hover:border-neutral-600"
                }`}
              >
                <div
                  className={`font-medium ${cutStyle === "final" ? "text-white" : "text-neutral-400"}`}
                >
                  Final Cut (beta)
                </div>
                <p className="mt-1 text-sm text-neutral-500">
                  Faster pacing aimed at target duration. May cut moments to
                  meet time constraints.
                </p>
              </button>
            </div>
          </div>

          {/* Target Duration Slider */}
          <div>
            <Label htmlFor="targetDuration" className="text-white block mb-1">
              Target Duration: {formatDuration(targetDuration)}
            </Label>
            <input
              id="targetDuration"
              type="range"
              min="5"
              max="300"
              value={targetDuration}
              onChange={(e) => setTargetDuration(Number(e.target.value))}
              className="w-full h-2 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-white"
            />
            <p className="mt-1 text-sm text-neutral-500">
              {cutStyle === "rough"
                ? "The duration you intend your rough cut to be."
                : "The duration you intend your final cut to be."}
            </p>
          </div>

          {/* Pacing Slider */}
          <div>
            <Label htmlFor="pacing" className="text-white block mb-1">
              Pacing: {pacing.toFixed(1)}s
            </Label>
            <input
              id="pacing"
              type="range"
              min="0.5"
              max="3"
              step="0.1"
              value={pacing}
              onChange={(e) => setPacing(Number(e.target.value))}
              className="w-full h-2 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-white"
            />
            <p className="mt-1 text-sm text-neutral-500">
              Controls the average length of each clip between cuts.
            </p>
          </div>

          {/* Additional Instructions */}
          <div>
            <Label
              htmlFor="additionalInstructions"
              className="text-white block mb-2"
            >
              Additional Instructions
            </Label>
            <textarea
              id="additionalInstructions"
              value={additionalInstructions}
              onChange={(e) => setAdditionalInstructions(e.target.value)}
              rows={4}
              className="w-full px-4 py-3 bg-neutral-800 border border-neutral-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-white resize-none"
              placeholder="Example - Make me a cooking video with everything in order it was shot, except include 5 shots from the final plating as the hook of the video. Include a clip for every single instance I add a pepperoni to the pizza - i want this section to be a series of fast paced jump cuts"
            />
          </div>

          {/* Continue Button */}
          <Button
            type="submit"
            className="w-full bg-white text-black hover:bg-neutral-200 rounded-full"
          >
            Continue
          </Button>
        </form>
      </div>
    </div>
  );
}
