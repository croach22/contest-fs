"use client";
import React from "react";
import { PlayerRef } from "@remotion/player";
import {
  Canvas,
  CANVAS_PADDING,
} from "@/components/nle-editor/editor/canvas/canvas";
import {
  Inspector,
  INSPECTOR_WIDTH,
} from "@/components/nle-editor/editor/inspector/inspector";
import {
  useLoop,
  useSelectedItems,
} from "@/components/nle-editor/editor/utils/use-context";
import { clamp } from "@/components/nle-editor/editor/utils/clamp";
import {
  forceSpecificCursor,
  stopForcingSpecificCursor,
} from "@/components/nle-editor/editor/force-specific-cursor";
import { isLeftClick } from "@/components/nle-editor/editor/utils/is-left-click";
import type { Album } from "@/types/album";
import type { Project, ProjectClip } from "@/types/project";
import {
  SparkleIcon,
  SearchIcon,
  LayoutGrid,
  CaptionsIcon,
  PanelRightOpen,
} from "lucide-react";
import ProjectScenes from "./storyboard/project-scenes";
import MediaTab from "./components/media-tab";
import AssistantTab from "./components/assistant-tab";
import CaptionsPanel from "./components/captions-panel";

export type V2Tab =
  | "assistant"
  | "editor"
  | "media"
  | "storyboard"
  | "captions";

const MIN_SIDE_PANEL_WIDTH = 320;
const MAX_SIDE_PANEL_WIDTH = 1400;
const MIN_INSPECTOR_WIDTH = 260;
const MAX_INSPECTOR_WIDTH = 520;
const BASE_PLAYER_WIDTH = 1080 + CANVAS_PADDING * 2;

export default function TopPanelV2({
  playerRef,
  active,
  onChange,
  folder,
  project,
  isRefreshing,
  setIsRefreshing,
  assistantInput,
  setAssistantInput,
}: {
  playerRef: React.RefObject<PlayerRef | null>;
  active: V2Tab;
  onChange: (tab: V2Tab) => void;
  folder: Album;
  project: Project;
  isRefreshing: boolean;
  setIsRefreshing: (value: boolean) => void;
  assistantInput: string;
  setAssistantInput: (value: string) => void;
}) {
  const loop = useLoop();
  const { selectedItems } = useSelectedItems();
  const [localFolder, setLocalFolder] = React.useState<Album>(folder);
  const [sidePanelWidth, setSidePanelWidth] = React.useState<number | null>(
    null,
  );
  const [inspectorWidth, setInspectorWidth] =
    React.useState<number>(INSPECTOR_WIDTH);
  const [isInspectorOpen, setIsInspectorOpen] = React.useState(false);
  const [inspectorManuallyClosed, setInspectorManuallyClosed] =
    React.useState(false);
  const sidePanelRef = React.useRef<HTMLDivElement | null>(null);
  const lastSelectionRef = React.useRef<string[]>([]);

  React.useEffect(() => {
    const hasSelection = selectedItems.length > 0;
    const selectionChanged =
      selectedItems.join(",") !== lastSelectionRef.current.join(",");

    lastSelectionRef.current = selectedItems;

    if (!hasSelection) {
      setIsInspectorOpen(false);
      setInspectorManuallyClosed(false);
      return;
    }

    if (selectionChanged || !inspectorManuallyClosed) {
      setIsInspectorOpen(true);
    }
  }, [selectedItems, inspectorManuallyClosed]);

  const handleInspectorClose = React.useCallback(() => {
    setInspectorManuallyClosed(true);
    setIsInspectorOpen(false);
  }, []);

  const handleInspectorOpen = React.useCallback(() => {
    setInspectorManuallyClosed(false);
    setIsInspectorOpen(true);
  }, []);

  const handleSideResizeStart = React.useCallback(
    (e: React.PointerEvent) => {
      if (!isLeftClick(e)) {
        return;
      }

      const startX = e.clientX;
      const initialWidth =
        sidePanelWidth ??
        sidePanelRef.current?.getBoundingClientRect().width ??
        420;

      forceSpecificCursor("col-resize");

      const onPointerMove = (moveEvent: PointerEvent) => {
        const delta = moveEvent.clientX - startX;
        const next = clamp({
          value: initialWidth + delta,
          min: MIN_SIDE_PANEL_WIDTH,
          max: MAX_SIDE_PANEL_WIDTH,
        });
        setSidePanelWidth(next);
      };

      const onPointerUp = () => {
        stopForcingSpecificCursor();
        window.removeEventListener("pointermove", onPointerMove);
      };

      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp, { once: true });
    },
    [sidePanelWidth],
  );

  const handleInspectorResizeStart = React.useCallback(
    (e: React.PointerEvent) => {
      if (!isLeftClick(e)) {
        return;
      }

      const startX = e.clientX;
      const startingWidth = inspectorWidth;

      forceSpecificCursor("col-resize");

      const onPointerMove = (moveEvent: PointerEvent) => {
        const delta = moveEvent.clientX - startX;
        const next = clamp({
          value: startingWidth - delta,
          min: MIN_INSPECTOR_WIDTH,
          max: MAX_INSPECTOR_WIDTH,
        });
        setInspectorWidth(next);
      };

      const onPointerUp = () => {
        stopForcingSpecificCursor();
        window.removeEventListener("pointermove", onPointerMove);
      };

      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp, { once: true });
    },
    [inspectorWidth],
  );

  const playerColumnWidth = React.useMemo(() => {
    if (isInspectorOpen) {
      return `clamp(760px, 52vw, ${BASE_PLAYER_WIDTH + inspectorWidth + 56}px)`;
    }

    return `clamp(720px, 48vw, ${BASE_PLAYER_WIDTH + 40}px)`;
  }, [inspectorWidth, isInspectorOpen]);

  const TabButton = ({
    tab,
    icon: Icon,
    label,
  }: {
    tab: V2Tab;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
  }) => (
    <button
      className={`w-full p-3 flex flex-col items-center gap-1 rounded-md transition-all ${
        active === tab
          ? "bg-neutral-700"
          : "bg-neutral-900 hover:bg-neutral-700"
      }`}
      onClick={() => onChange(tab)}
      title={label}
    >
      <Icon className="size-4 text-neutral-200" />
      <span className="text-neutral-200 text-xs font-medium">{label}</span>
    </button>
  );

  const activePanel = React.useMemo(() => {
    if (active === "captions") {
      return <CaptionsPanel />;
    }

    if (active === "media") {
      return (
        <div className="flex-1 w-full overflow-auto custom-scroll bg-editor-starter-bg">
          <MediaTab
            project={project}
            folder={localFolder}
            setFolder={setLocalFolder}
            selectedClip={null as unknown as ProjectClip | null}
            onClipSelection={() => {}}
            setPlaybackState={() => {}}
          />
        </div>
      );
    }

    if (active === "assistant") {
      return (
        <div className="flex-1 w-full overflow-auto custom-scroll bg-editor-starter-bg">
          <AssistantTab
            project={project}
            playerRef={playerRef}
            onGoToEditor={() => onChange("editor")}
            isRefreshing={isRefreshing}
            setIsRefreshing={setIsRefreshing}
            input={assistantInput}
            onInputChange={setAssistantInput}
          />
        </div>
      );
    }

    if (active === "storyboard") {
      return (
        <div className="flex-1 w-full overflow-auto custom-scroll bg-editor-starter-bg">
          <ProjectScenes projectId={project.id} />
        </div>
      );
    }

    return null;
  }, [
    active,
    assistantInput,
    isRefreshing,
    localFolder,
    onChange,
    playerRef,
    project,
    setAssistantInput,
    setIsRefreshing,
  ]);

  const canResizeSidePanel = Boolean(activePanel);

  return (
    <div className="relative h-full w-full flex-1">
      <div className="absolute flex h-full w-full flex-row overflow-hidden">
        {/* Left rail with tabs */}
        <div className="w-24 shrink-0 border-r border-neutral-700 bg-editor-starter-bg flex flex-col p-3 space-y-2">
          <TabButton tab="assistant" icon={SparkleIcon} label="Assistant" />
          <TabButton tab="media" icon={SearchIcon} label="Search" />
          <TabButton tab="storyboard" icon={LayoutGrid} label="Storyboard" />
          <TabButton tab="captions" icon={CaptionsIcon} label="Captions" />
        </div>

        {/* Main content + player + inspector */}
        <div className="flex flex-1 flex-row overflow-hidden px-3 py-2 gap-3 bg-editor-starter-bg">
          {activePanel ? (
            <div
              ref={sidePanelRef}
              className="flex min-w-[320px] max-w-[1300px] flex-1 overflow-hidden rounded-lg border border-neutral-800 bg-editor-starter-panel"
              style={
                sidePanelWidth ? { width: sidePanelWidth, flex: "0 0 auto" } : {}
              }
            >
              {activePanel}
            </div>
          ) : null}

          {canResizeSidePanel ? (
            <div
              className="w-1.5 cursor-col-resize rounded-md bg-neutral-800/80 transition-colors hover:bg-neutral-700"
              onPointerDown={handleSideResizeStart}
              title="Resize side panel"
            />
          ) : null}

          <div
            className="flex flex-row flex-shrink-0 items-stretch gap-3"
            style={{ width: playerColumnWidth }}
          >
            <div className="flex flex-1 overflow-hidden rounded-lg border border-neutral-800 bg-editor-starter-panel">
              <Canvas
                playerRef={playerRef}
                loop={loop}
                isRefreshing={isRefreshing}
              />
            </div>

            {isInspectorOpen ? (
              <>
                <div
                  className="w-1.5 cursor-col-resize rounded-md bg-neutral-800/80 transition-colors hover:bg-neutral-700"
                  onPointerDown={handleInspectorResizeStart}
                  title="Resize inspector"
                />
                <Inspector
                  onClose={handleInspectorClose}
                  width={inspectorWidth}
                />
              </>
            ) : selectedItems.length > 0 ? (
              <button
                type="button"
                onClick={handleInspectorOpen}
                className="flex items-center justify-center rounded-md border border-neutral-800 bg-neutral-900/70 px-2 text-neutral-200 transition-colors hover:bg-neutral-800"
                title="Open inspector"
              >
                <PanelRightOpen className="size-4" />
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
