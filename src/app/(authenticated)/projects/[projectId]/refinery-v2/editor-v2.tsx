"use client";
import React, { useCallback, useMemo, useRef, useState } from "react";
import type { PlayerRef } from "@remotion/player";
import { Toaster } from "sonner";
import { ActionRow } from "@/components/nle-editor/editor/action-row/action-row";
import { DownloadRemoteAssets } from "@/components/nle-editor/editor/caching/download-remote-assets";
import { UseLocalCachedAssets } from "@/components/nle-editor/editor/caching/use-local-cached-assets";
import { ContextProvider } from "@/components/nle-editor/editor/context-provider";
import { FEATURE_RESIZE_TIMELINE_PANEL } from "@/components/nle-editor/editor/flags";
import { ForceSpecificCursor } from "@/components/nle-editor/editor/force-specific-cursor";
import { PlaybackControls } from "@/components/nle-editor/editor/playback-controls";
import { PreviewSizeProvider } from "@/components/nle-editor/editor/preview-size-provider";
import { PlayerScrubProvider } from "@/components/nle-editor/editor/context/player-scrub-context";
import { TimelineResizer } from "@/components/nle-editor/editor/timeline-resizer";
import { Timeline } from "@/components/nle-editor/editor/timeline/timeline";
import { TimelineContainer } from "@/components/nle-editor/editor/timeline/timeline-container";
import { DragOverlayProvider } from "@/components/nle-editor/editor/drag-overlay-provider";
import { WaitForInitialized } from "@/components/nle-editor/editor/wait-for-initialized";
import { AutoSave } from "@/components/nle-editor/editor/auto-save";
import "@/components/nle-editor/editor/editor-starter.css";
import TopPanelV2, { type V2Tab } from "./top-panel-v2";
import Link from "next/link";
import ClikLogo from "@/components/icon/clicklogo";
import { ChevronLeft, ChevronDown } from "lucide-react";
import type { Album } from "@/types/album";
import type { Project } from "@/types/project";
import {
  TranscriptionMapContext,
  type TranscriptItem,
  type TranscriptionInfo,
} from "@/components/nle-editor/editor/captioning/transcription-map-context";
import { assetKeyFor } from "@/components/nle-editor/remotion/asset-key";
import { transcriptionItemsToCaptions } from "@/components/nle-editor/editor/captioning/transcription-items-to-captions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Icon } from "@iconify/react";
import { toast } from "@/hooks/use-toast";
import {
  useWriteContext,
  useCurrentStateAsRef,
} from "@/components/nle-editor/editor/utils/use-context";
import { getCompositionDuration } from "@/components/nle-editor/editor/utils/get-composition-duration";
import { triggerLambdaRender } from "@/components/nle-editor/editor/rendering/render-state";
import { useXmlExport } from "@/components/nle-editor/editor/rendering/use-xml-export";

const ExportDropdown = ({ project }: { project: Project }) => {
  const [exportSelectOpen, setExportSelectOpen] = useState(false);
  const [isVideoExporting, setIsVideoExporting] = useState(false);
  const { setState } = useWriteContext();
  const stateRef = useCurrentStateAsRef();
  const { startXmlExport, isXmlExporting } = useXmlExport({
    projectId: project.id,
  });

  const handleVideoExport = useCallback(async () => {
    if (isVideoExporting) {
      return;
    }

    const currentState = stateRef.current;
    if (!currentState) {
      toast({
        title: "Export unavailable",
        description: "Editor state is not ready yet. Try again shortly.",
      });
      return;
    }

    const {
      undoableState: {
        assets,
        tracks,
        items,
        compositionHeight,
        compositionWidth,
        fps,
      },
    } = currentState;

    const durationInFrames = getCompositionDuration(Object.values(items));

    setExportSelectOpen(false);
    setIsVideoExporting(true);

    try {
      await triggerLambdaRender({
        compositionHeight,
        compositionWidth,
        compositionDurationInSeconds: durationInFrames / fps,
        tracks,
        setState,
        assets,
        items,
        codec: "h264",
      });
      toast({
        title: "Render started",
        description: "Rendering started. Track progress in the tasks panel.",
      });
    } catch (err) {
      toast({
        title: "Render failed",
        description: "There was an error starting the render. Please retry.",
      });
      // eslint-disable-next-line no-console
      console.error("Error triggering remotion render:", err);
    } finally {
      setIsVideoExporting(false);
    }
  }, [isVideoExporting, setExportSelectOpen, setState, stateRef]);

  const handleXmlExport = useCallback(
    (format: "premiere" | "davinci" | "fcp") => {
      setExportSelectOpen(false);
      void startXmlExport(format);
    },
    [startXmlExport],
  );

  const isAnyExporting = isVideoExporting || isXmlExporting;

  return (
    <DropdownMenu open={exportSelectOpen} onOpenChange={setExportSelectOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          size="sm"
          className="bg-white text-black px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1 hover:bg-neutral-100 transition-colors disabled:cursor-not-allowed disabled:opacity-70"
          disabled={isAnyExporting}
        >
          <Icon
            icon={
              isAnyExporting ? "lucide:loader-2" : "bi:file-earmark-arrow-down"
            }
            className={`size-4 ${isAnyExporting ? "animate-spin" : ""}`}
          />
          {isAnyExporting ? "Exporting..." : "Export"}
          <ChevronDown className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="bg-neutral-900 border-neutral-800 text-white">
        <DropdownMenuItem
          className="hover:!bg-neutral-700"
          disabled={isVideoExporting}
          onClick={() => {
            void handleVideoExport();
          }}
        >
          MP4
        </DropdownMenuItem>
        <DropdownMenuItem
          className="hover:!bg-neutral-700"
          disabled={isXmlExporting}
          onClick={() => handleXmlExport("premiere")}
        >
          Premiere XML
        </DropdownMenuItem>
        <DropdownMenuItem
          className="hover:!bg-neutral-700"
          disabled={isXmlExporting}
          onClick={() => handleXmlExport("davinci")}
        >
          DaVinci Resolve XML
        </DropdownMenuItem>
        <DropdownMenuItem
          className="hover:!bg-neutral-700"
          disabled={isXmlExporting}
          onClick={() => handleXmlExport("fcp")}
        >
          Final Cut Pro XML
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default function EditorV2({
  active,
  onChange,
  folder,
  project,
}: {
  active: V2Tab;
  onChange: (t: V2Tab) => void;
  folder: Album;
  project: Project;
}) {
  const playerRef = useRef<PlayerRef | null>(null);
  const transcriptionMap = useMemo(() => {
    const map = new Map<string, TranscriptionInfo>();
    const assets = project.project_assets ?? [];

    for (const projectAsset of assets) {
      const photo = projectAsset.photos;
      if (!photo) {
        continue;
      }

      const rawItems = photo.transcription?.items;
      const transcriptItems =
        rawItems && Array.isArray(rawItems)
          ? (rawItems as TranscriptItem[])
          : undefined;
      const captions =
        transcriptItems != null
          ? transcriptionItemsToCaptions(transcriptItems)
          : [];

      const info: TranscriptionInfo = {
        assetId: photo.id,
        items: captions,
      };

      const key = assetKeyFor(photo.filename, photo.file_size_bytes);
      if (!map.has(key)) {
        map.set(key, info);
      }
    }

    return map;
  }, [project.project_assets]);

  return (
    <div className="bg-editor-starter-bg border-b border-b-editor-starter-border flex h-screen w-screen flex-col items-center justify-between">
      <TranscriptionMapContext.Provider value={transcriptionMap}>
        <ContextProvider>
          <WaitForInitialized>
            <PreviewSizeProvider>
              <div className="flex items-center justify-between bg-editor-starter-panel w-full p-3">
                <Link className="flex items-baseline gap-2" href={"/projects"}>
                  <ChevronLeft className="size-5 text-neutral-100" />
                  <ClikLogo className="h-7 w-20" />
                </Link>
                <div className="flex items-center gap-4 min-w-0">
                  <ActionRow playerRef={playerRef} />
                  <div className="text-xs text-neutral-400 hidden md:block">
                    Auto saved on{" "}
                    {new Date(project.modified_time).toLocaleString()}
                  </div>
                  <h3 className="font-semibold text-white truncate max-w-[40vw]">
                    {project.name}
                  </h3>
                  <div className="hidden lg:flex flex-col items-start gap-2">
                    <ExportDropdown project={project} />
                  </div>
                </div>
              </div>
              <DragOverlayProvider playerRef={playerRef}>
                <PlayerScrubProvider>
                  <TopPanelV2
                    playerRef={playerRef}
                    active={active}
                    onChange={onChange}
                    folder={folder}
                    project={project}
                  />
                  <PlaybackControls playerRef={playerRef} />
                  {FEATURE_RESIZE_TIMELINE_PANEL && <TimelineResizer />}
                  <AutoSave delay={1500} />
                  <TimelineContainer playerRef={playerRef}>
                    <Timeline playerRef={playerRef} />
                  </TimelineContainer>
                </PlayerScrubProvider>
              </DragOverlayProvider>
            </PreviewSizeProvider>
          </WaitForInitialized>
          <ForceSpecificCursor />
          <DownloadRemoteAssets />
          <UseLocalCachedAssets />
          <Toaster theme="dark" />
        </ContextProvider>
      </TranscriptionMapContext.Provider>
    </div>
  );
}
