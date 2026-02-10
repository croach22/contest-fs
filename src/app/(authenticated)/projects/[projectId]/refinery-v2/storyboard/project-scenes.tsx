import React, { useEffect, useState, useMemo } from "react";
import { ProjectScene } from "@/types/scene";
import SceneCard from "./scene-card";
import StoryboardSkeleton from "./storyboard-skeleton";
import { Clapperboard, Loader2 } from "lucide-react";
import { useRemotionHighlights } from "./use-remotion-highlights";

interface ProjectScenesProps {
  scenes: ProjectScene[];
  isRefreshing: boolean;
}

export default function ProjectScenes({
  scenes,
  isRefreshing,
}: ProjectScenesProps) {
  const [shouldRenderScenes, setShouldRenderScenes] = useState(false);

  const sortedScenes = useMemo(() => {
    return [...scenes].sort((a, b) => a.position - b.position);
  }, [scenes]);

  const sceneHighlights = useRemotionHighlights(sortedScenes);

  // Defer scene rendering to improve tab switching performance
  useEffect(() => {
    if (scenes && scenes.length > 0) {
      // Small delay to let the tab switch animation complete
      const timer = setTimeout(() => {
        setShouldRenderScenes(true);
      }, 25);
      return () => clearTimeout(timer);
    }
  }, [scenes]);

  // Show loading state if refreshing
  if (isRefreshing) {
    return (
      <div className="h-full flex flex-col items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
          <p className="text-white text-sm font-medium">
            Generating storyboard...
          </p>
        </div>
      </div>
    );
  }

  // Show empty state if no scenes
  if (!scenes || scenes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center">
        <Clapperboard className="w-12 h-12 text-neutral-600 mb-4" />
        <h3 className="text-white font-semibold mb-2">No Scenes Available</h3>
        <p className="text-neutral-400 text-sm">
          This project doesn&apos;t have any scenes yet. Scenes will appear here
          once they&apos;re created.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-neutral-700">
        <div className="flex items-center gap-2">
          <Clapperboard className="w-5 h-5 text-neutral-400" />
          <h2 className="text-white font-semibold">Project Storyboard</h2>
        </div>
      </div>

      {/* Scenes List */}
      <div className="flex-1 overflow-y-auto custom-scroll">
        <div className="p-2 sm:p-4 space-y-3 sm:space-y-4">
          {shouldRenderScenes ? (
            sortedScenes.map((scene, index) => {
              const videoItems = sceneHighlights.get(scene.id) || [];
              return (
                <SceneCard
                  key={scene.id}
                  scene={scene}
                  sceneNumber={index + 1}
                  videoItems={videoItems}
                />
              );
            })
          ) : (
            <StoryboardSkeleton />
          )}
        </div>
      </div>
    </div>
  );
}
