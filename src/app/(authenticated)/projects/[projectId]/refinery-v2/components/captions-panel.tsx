"use client";

import React from "react";
import { CaptionFullVideoSection } from "@/components/nle-editor/editor/captioning/caption-full-video";

export default function CaptionsPanel() {
  return (
    <div className="w-[350px] shrink-0 border-r border-neutral-700 overflow-auto custom-scroll bg-editor-starter-bg p-6">
      <h2 className="text-xl font-semibold text-white mb-6">Captions</h2>
      <div className="space-y-6">
        <CaptionFullVideoSection />
      </div>
    </div>
  );
}
