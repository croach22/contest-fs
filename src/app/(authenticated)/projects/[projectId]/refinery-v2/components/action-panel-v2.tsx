"use client";
import React, { useState } from "react";
import { SparkleIcon, FilmIcon, SearchIcon, LayoutGrid } from "lucide-react";
import type { Project } from "@/types/project";
import type { Album } from "@/types/album";
import MediaTab from "./media-tab";

type Tab = "assistant" | "outline" | "media" | "storyboard";

export default function ActionPanelV2({
  project,
  folder,
}: {
  project: Project;
  folder: Album;
}) {
  const [active, setActive] = useState<Tab>("assistant");

  const TabButton = ({
    tab,
    icon: Icon,
    label,
  }: {
    tab: Tab;
    icon: React.ComponentType<any>;
    label: string;
  }) => (
    <button
      className={`w-full p-3 flex flex-col items-center gap-1 rounded-md transition-all ${
        active === tab ? "bg-neutral-700" : "bg-neutral-900 hover:bg-neutral-700"
      }`}
      onClick={() => setActive(tab)}
    >
      <Icon className="size-4 text-neutral-200" />
      <span className="text-neutral-200 text-xs font-medium">{label}</span>
    </button>
  );

  return (
    <div className="flex border-r h-full border-neutral-700 overflow-hidden">
      <div className="w-24 border-r border-neutral-700 flex flex-col p-3 space-y-2">
        <TabButton tab="assistant" icon={SparkleIcon} label="Assistant" />
        <TabButton tab="outline" icon={FilmIcon} label="Outline" />
        <TabButton tab="media" icon={SearchIcon} label="Search" />
        <TabButton tab="storyboard" icon={LayoutGrid} label="Storyboard" />
      </div>

      <div className="flex-1 overflow-auto custom-scroll">
        {active === "assistant" && (
          <div className="p-4 text-sm text-neutral-300">
            Assistant coming soon.
          </div>
        )}
        {active === "outline" && (
          <div className="p-4 text-sm text-neutral-300">Outline coming soon.</div>
        )}
        {active === "media" && <MediaTab folder={folder} />}
        {active === "storyboard" && (
          <div className="p-4 text-sm text-neutral-300">
            Storyboard coming soon.
          </div>
        )}
      </div>
    </div>
  );
}
