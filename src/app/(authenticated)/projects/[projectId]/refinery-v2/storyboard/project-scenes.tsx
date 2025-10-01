import React, { useCallback, useEffect, useState, useMemo } from "react";
import { ProjectScenesResponse } from "@/types/scene";
import projectsService from "@/services/projects.service";
import SceneCard from "./scene-card";
import StoryboardSkeleton from "./storyboard-skeleton";
import { AlertCircle, Clapperboard } from "lucide-react";
import { useRemotionHighlights } from "./use-remotion-highlights";

interface ProjectScenesProps {
  projectId: number;
}

export default function ProjectScenes({ projectId }: ProjectScenesProps) {
  const [scenesData, setScenesData] = useState<ProjectScenesResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shouldRenderScenes, setShouldRenderScenes] = useState(false);

  const sortedScenes = useMemo(() => {
    return scenesData?.scenes.sort((a, b) => a.position - b.position) || [];
  }, [scenesData?.scenes]);
  
  const sceneHighlights = useRemotionHighlights(sortedScenes);

  console.log("sceneHighlights", sceneHighlights);

  const fetchScenes = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await projectsService.getProjectScenes(projectId);
      setScenesData(data);
    } catch (err) {
      console.error("Error fetching scenes:", err);
      setError("Failed to load project scenes. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    if (projectId) {
      fetchScenes();
    }
  }, [projectId, fetchScenes]);

  // Defer scene rendering to improve tab switching performance
  useEffect(() => {
    if (!loading && scenesData) {
      // Small delay to let the tab switch animation complete
      const timer = setTimeout(() => {
        setShouldRenderScenes(true);
      }, 25);
      return () => clearTimeout(timer);
    }
  }, [loading, scenesData]);

  if (loading) {
    return <StoryboardSkeleton />;
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center">
        <AlertCircle className="w-12 h-12 text-red-400 mb-4" />
        <h3 className="text-white font-semibold mb-2">Error Loading Scenes</h3>
        <p className="text-neutral-400 text-sm mb-4">{error}</p>
        <button
          onClick={fetchScenes}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-neutral-900 text-white text-sm rounded-md transition-colors"
          aria-label="Retry loading project scenes"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!scenesData || !scenesData.scenes.length) {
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
