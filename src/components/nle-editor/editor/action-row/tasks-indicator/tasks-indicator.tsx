import * as Popover from "@radix-ui/react-popover";
import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePostHogTracking } from "@/context/posthog.context";
import { getDownloadTasks } from "../../caching/download-tasks";
import {
  useDownloadProgresses,
  useLocalUrls,
} from "../../caching/load-to-blob-url";
import { FEATURE_WARN_ON_LONG_RUNNING_PROCESS_IN_PROGRESS } from "../../flags";
import { clsx } from "../../utils/clsx";
import {
  useAssets,
  useAssetStatus,
  useCaptionState,
  useRendering,
} from "../../utils/use-context";
import { assetContextToAssetTasks } from "./asset-uploads-to-task";
import { CircularTaskIndicator } from "./circular-task-indicator";
import { getTasks, Task } from "./get-tasks";
import { getTasksLabel } from "./get-tasks-label";
import { TasksContent } from "./tasks-content";

export const taskIndicatorRef = React.createRef<{
  open: () => void;
  close: () => void;
}>();

const InnerTasksIndicator: React.FC<{
  tasks: Task[];
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  needsAttention: boolean;
}> = ({ tasks, isOpen, setIsOpen, needsAttention }) => {
  const { label, progress: progressLabel } = getTasksLabel(tasks);

  const isActive =
    progressLabel.type === "numeric-progress" ||
    progressLabel.type === "working";

  useEffect(() => {
    if (!FEATURE_WARN_ON_LONG_RUNNING_PROCESS_IN_PROGRESS) {
      return;
    }

    if (
      progressLabel.type !== "numeric-progress" &&
      progressLabel.type !== "working"
    ) {
      return;
    }

    window.onbeforeunload = () => {
      return "Are you sure you want to leave?";
    };

    return () => {
      window.onbeforeunload = null;
    };
  }, [progressLabel.type]);

  return (
    <Popover.Root open={isOpen} onOpenChange={setIsOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          className="editor-starter-focus-ring w-[200px]"
          aria-label="Tasks"
        >
          <div
            className={clsx(
              "flex cursor-default items-center gap-3 rounded px-2 py-2 pr-3 hover:bg-white/5",
              isOpen && "bg-white/105",
              needsAttention && "bg-red-500/10",
              isActive && "border-2 border-blue-400/50 animate-pulse",
            )}
          >
            <CircularTaskIndicator progress={progressLabel} />
            <div className="text-xs text-neutral-400 select-none">{label}</div>
            {needsAttention ? (
              <span
                className="relative ml-auto flex h-2.5 w-2.5 items-center justify-center"
                aria-hidden="true"
              >
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-70" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
              </span>
            ) : null}
          </div>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content side="bottom" align="start">
          {tasks.length > 0 ? <TasksContent tasks={tasks} /> : null}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};

export const TasksIndicator: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [needsAttention, setNeedsAttention] = useState(false);
  const { trackExportCompleted } = usePostHogTracking();
  const renderState = useRendering();
  const captionState = useCaptionState();
  const { assetStatus } = useAssetStatus();
  const { assets } = useAssets();
  const downloadProgresses = useDownloadProgresses();
  const localUrls = useLocalUrls();

  const tasks = useMemo(() => {
    return getTasks({
      renderState,
      captioning: captionState,
      assetUploads: assetContextToAssetTasks({ assetStatus, assets }),
      downloadProgresses: getDownloadTasks({
        downloadProgresses,
        assets,
        localUrls,
      }),
    });
  }, [
    renderState,
    captionState,
    assetStatus,
    assets,
    downloadProgresses,
    localUrls,
  ]);

  const downloadedRenderTasks = useRef<Set<string>>(new Set<string>());
  const acknowledgedRenderTasks = useRef<Set<string>>(new Set<string>());

  // Extract project ID from URL path
  const getProjectIdFromUrl = useCallback(() => {
    if (typeof window === "undefined") return undefined;
    const match = /\/projects\/(\d+)/.exec(window.location.pathname);
    return match ? parseInt(match[1], 10) : undefined;
  }, []);

  useEffect(() => {
    const activeTaskIds = new Set(renderState.map((task) => task.id));

    downloadedRenderTasks.current.forEach((trackedId) => {
      if (!activeTaskIds.has(trackedId)) {
        downloadedRenderTasks.current.delete(trackedId);
      }
    });

    renderState.forEach((task) => {
      if (task.status.type !== "done") {
        downloadedRenderTasks.current.delete(task.id);
        return;
      }

      if (downloadedRenderTasks.current.has(task.id)) {
        return;
      }

      downloadedRenderTasks.current.add(task.id);

      // Track export completion in PostHog
      const projectId = getProjectIdFromUrl();
      const renderTimeSeconds = (task.status.doneAt - task.startedAt) / 1000;
      trackExportCompleted("mp4", projectId, renderTimeSeconds);

      const anchor = document.createElement("a");
      anchor.href = task.status.outputFile;
      anchor.download = task.outputName;
      anchor.style.display = "none";
      anchor.target = "_blank";
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    });
  }, [renderState, trackExportCompleted, getProjectIdFromUrl]);

  useEffect(() => {
    const activeTaskIds = new Set(renderState.map((task) => task.id));

    acknowledgedRenderTasks.current.forEach((trackedId) => {
      if (!activeTaskIds.has(trackedId)) {
        acknowledgedRenderTasks.current.delete(trackedId);
      }
    });

    renderState.forEach((task) => {
      if (task.status.type !== "done") {
        acknowledgedRenderTasks.current.delete(task.id);
        return;
      }

      if (isOpen) {
        acknowledgedRenderTasks.current.add(task.id);
      }
    });

    const hasUnacknowledged = renderState.some(
      (task) =>
        task.status.type === "done" &&
        !acknowledgedRenderTasks.current.has(task.id),
    );

    setNeedsAttention(hasUnacknowledged);
  }, [renderState, isOpen]);

  useImperativeHandle(taskIndicatorRef, () => {
    return {
      open: () => {
        setIsOpen(true);
      },
      close: () => {
        setIsOpen(false);
      },
    };
  }, [setIsOpen]);

  if (tasks.length === 0) {
    return null;
  }

  return (
    <InnerTasksIndicator
      tasks={tasks}
      isOpen={isOpen}
      setIsOpen={setIsOpen}
      needsAttention={needsAttention}
    />
  );
};
