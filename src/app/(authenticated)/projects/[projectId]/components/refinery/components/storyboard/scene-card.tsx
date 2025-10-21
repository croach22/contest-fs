import React, { useState, useMemo } from "react";
import { ProjectScene, VideoSegment } from "@/types/scene";
import { ChevronDown, ChevronRight, Film, Video } from "lucide-react";
import StoryboardTimelineClip from "./storyboard-timeline-clip";
import { cn } from "@/lib/utils";

interface SceneCardProps {
  scene: ProjectScene;
  sceneNumber: number;
}

function SceneCard({ scene, sceneNumber }: SceneCardProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  // Merge consecutive segments with the same photo ID and calculate proportional widths
  const { mergedSegments, totalDuration } = useMemo(() => {
    const segments = scene.scene_video_segments.map(
      (svs) => svs.video_segments,
    );
    const merged: VideoSegment[] = [];

    for (let i = 0; i < segments.length; i++) {
      const currentSegment = segments[i];

      // Check if we can merge with the last merged segment
      if (merged.length > 0) {
        const lastMerged = merged[merged.length - 1];

        // Merge if same photo ID and segments are consecutive (no gap)
        if (
          lastMerged.photo_id === currentSegment.photo_id &&
          Math.abs(lastMerged.end_time - currentSegment.start_time) < 0.1
        ) {
          // Extend the end time and combine titles/screenplays
          lastMerged.end_time = currentSegment.end_time;
          continue;
        }
      }

      // Add as new segment (create a copy to avoid mutations)
      merged.push({ ...currentSegment });
    }

    // Calculate total duration for proportional sizing
    const totalDuration = merged.reduce((total, segment) => {
      return total + (segment.end_time - segment.start_time);
    }, 0);

    const mergedSortedSegments = merged.sort((a, b) => {
      return (
        new Date(a.photos.capture_time || "").getTime() -
        new Date(b.photos.capture_time || "").getTime()
      );
    });

    return { mergedSegments: mergedSortedSegments, totalDuration };
  }, [scene.scene_video_segments]);

  return (
    <div className="bg-neutral-900 rounded-lg border border-neutral-700 overflow-hidden">
      {/* Scene Header */}
      <button
        onClick={toggleExpanded}
        className="w-full p-4 flex items-center justify-between hover:bg-neutral-800 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-inset"
        aria-expanded={isExpanded}
        aria-controls={`scene-${scene.id}-content`}
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Film className="w-4 h-4 text-neutral-400" />
            <span className="text-sm font-medium text-neutral-400">
              Scene {sceneNumber}
            </span>
          </div>
          <h3
            className="text-white font-semibold text-left"
            id={`scene-${scene.id}-header`}
          >
            {scene.title || `Scene ${sceneNumber}`}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-xs text-neutral-500">
            <Video className="w-3 h-3" />
            <span>
              {mergedSegments.length} segment
              {mergedSegments.length > 1 ? "s" : ""}
            </span>
          </div>
          {isExpanded ? (
            <ChevronDown className="w-4 h-4 text-neutral-400" />
          ) : (
            <ChevronRight className="w-4 h-4 text-neutral-400" />
          )}
        </div>
      </button>

      {/* Scene Content */}
      <div
        className={cn(
          "transition-all duration-300 ease-in-out",
          isExpanded
            ? "max-h-none opacity-100"
            : "max-h-0 opacity-0 overflow-hidden",
        )}
        id={`scene-${scene.id}-content`}
        role="region"
        aria-labelledby={`scene-${scene.id}-header`}
      >
        <div className="p-4">
          {mergedSegments.length > 0 ? (
            <div className="flex gap-1 overflow-x-auto">
              {mergedSegments.map((segment) => {
                const segmentDuration = segment.end_time - segment.start_time;
                const widthPercentage =
                  totalDuration > 0
                    ? (segmentDuration / totalDuration) * 100
                    : 100 / mergedSegments.length;

                return (
                  <div
                    key={`${segment.photo_id}-${segment.start_time}-${segment.end_time}`}
                    className="min-w-16"
                    style={{
                      width: `${widthPercentage}%`,
                      minWidth: "64px", // Ensure minimum readable width
                    }}
                  >
                    <StoryboardTimelineClip segment={segment} />
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-neutral-500">
              <Video className="w-8 h-8 mx-auto mb-2 text-neutral-600" />
              <p className="text-sm">No video segments in this scene</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default React.memo(SceneCard);
