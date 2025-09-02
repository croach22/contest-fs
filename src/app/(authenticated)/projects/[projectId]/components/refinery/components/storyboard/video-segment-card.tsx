import { VideoSegment } from "@/types/scene";
import { formatTimeSecond } from "@/lib/utils";
import { Clock } from "lucide-react";
import StoryboardTimelineClip from "./storyboard-timeline-clip";

interface VideoSegmentCardProps {
  segment: VideoSegment;
}

export default function VideoSegmentCard({ segment }: VideoSegmentCardProps) {
  return (
    <div className="bg-neutral-800 rounded-lg p-4 border border-neutral-700 hover:border-neutral-600 transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-2">
        <h4 className="text-white font-medium text-sm">
          {segment.title || "Untitled Segment"}
        </h4>
        <div className="flex flex-col sm:flex-row sm:items-end gap-2 text-xs text-neutral-400 shrink-0">
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span>
              {formatTimeSecond(segment.start_time)} -{" "}
              {formatTimeSecond(segment.end_time)}
            </span>
          </div>
          {segment.photos?.filename && (
            <span className="truncate">{segment.photos.filename}</span>
          )}
        </div>
      </div>

      {/* Storyboard Timeline Clip */}
      <div className="mb-3">
        <StoryboardTimelineClip segment={segment} />
      </div>
    </div>
  );
}
