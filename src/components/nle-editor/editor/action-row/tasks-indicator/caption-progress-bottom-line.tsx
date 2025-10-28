import { CaptioningTask } from "../../captioning/caption-state";
import { DevelopingEllipsis } from "../../captioning/developing-ellipsis";
import { formatRelativeTime } from "../../rendering/format-relative-time";
import { useCurrentTime } from "../../rendering/use-current-time";

export const CaptionProgressBottomLine: React.FC<{
  captionTask: CaptioningTask;
}> = ({ captionTask }) => {
  const time = useCurrentTime();

  if (captionTask.status.type === "done") {
    return (
      <div className="text-xs opacity-50">
        Done
        {" • "}
        {formatRelativeTime({
          timestamp: captionTask.status.doneAt,
          now: time,
        })}
      </div>
    );
  }

  if (captionTask.status.type === "captioning") {
    return (
      <div className="text-xs opacity-50">
        Processing {captionTask.processedAssets}/{captionTask.totalAssets}{" "}
        assets
        <DevelopingEllipsis />
      </div>
    );
  }

  if (captionTask.status.type === "error") {
    return (
      <div className="text-xs text-red-300">
        Errored: {captionTask.status.error.message}
      </div>
    );
  }

  return null;
};
