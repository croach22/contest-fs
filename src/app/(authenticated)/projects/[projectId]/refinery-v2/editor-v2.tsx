"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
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
import { MobileEditor } from "./mobile-editor";
import { useIsMobile } from "@/hooks/use-is-mobile";
import Link from "next/link";
import ClikLogo from "@/components/icon/clicklogo";
import { ChevronLeft } from "lucide-react";
import type { Album } from "@/types/album";
import type { Project } from "@/types/project";
import type { ProjectScene } from "@/types/scene";
import {
  TranscriptionMapContext,
  type TranscriptItem,
  type TranscriptionInfo,
} from "@/components/nle-editor/editor/captioning/transcription-map-context";
import { assetKeyFor } from "@/components/nle-editor/remotion/asset-key";
import { transcriptionItemsToCaptions } from "@/components/nle-editor/editor/captioning/transcription-items-to-captions";
import { ExportDropdown } from "./components/export-dropdown";
import { DownloadProjectAssets } from "./components/download-project-assets";
import projectsService from "@/services/projects.service";

export default function EditorV2({
  active,
  onChange,
  folder,
  setFolder,
  project,
  scenes,
  setScenes,
}: {
  active: V2Tab;
  onChange: (t: V2Tab) => void;
  folder: Album;
  setFolder: (folder: Album) => void;
  project: Project;
  scenes: ProjectScene[];
  setScenes: (scenes: ProjectScene[]) => void;
}) {
  const isMobile = useIsMobile();
  const playerRef = useRef<PlayerRef | null>(null);
  const hasGeneratedScenesRef = useRef(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isProjectScenesRefreshing, setIsProjectScenesRefreshing] =
    useState(false);
  const [assistantInput, setAssistantInput] = useState("");
  const [lastSaveTime, setLastSaveTime] = useState<string>(
    project.modified_time,
  );

  useEffect(() => {
    setLastSaveTime(project.modified_time);
  }, [project.modified_time]);

  useEffect(() => {
    const generateStoryboardIfNeeded = async () => {
      // Only generate once, if no scenes exist yet, and if we haven't already started
      if (
        hasGeneratedScenesRef.current ||
        isProjectScenesRefreshing ||
        (scenes && scenes.length > 0)
      ) {
        return;
      }

      hasGeneratedScenesRef.current = true;

      try {
        setIsProjectScenesRefreshing(true);
        const scenesResponse = await projectsService.createProjectScenes(
          project.id,
        );
        if (scenesResponse?.scenes) {
          setScenes(scenesResponse.scenes);
        }
      } catch (error) {
        console.error("Failed to generate storyboard:", error);
        hasGeneratedScenesRef.current = false; // Reset on error to allow retry
      } finally {
        setIsProjectScenesRefreshing(false);
      }
    };

    generateStoryboardIfNeeded();
  }, [
    project.id,
    scenes,
    setScenes,
    setIsProjectScenesRefreshing,
    isProjectScenesRefreshing,
  ]);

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
    <div className="bg-editor-starter-bg border-b border-b-editor-starter-border flex min-h-screen w-full flex-col items-center justify-between overflow-hidden">
      <TranscriptionMapContext.Provider value={transcriptionMap}>
        <ContextProvider>
          <WaitForInitialized>
            <PreviewSizeProvider>
              <div className="flex items-center justify-between bg-editor-starter-panel w-full p-3">
                <Link className="flex items-baseline gap-2" href={"/projects"}>
                  <ChevronLeft className="size-5 text-neutral-100" />
                  <ClikLogo className="h-5 w-14 md:h-7 md:w-20" />
                </Link>
                <div className="flex items-center gap-4 min-w-0">
                  <ActionRow playerRef={playerRef} />
                  <div className="text-xs text-neutral-400 hidden md:block">
                    Auto saved on {new Date(lastSaveTime).toLocaleString()}
                  </div>
                  <h3 className="font-semibold text-white truncate max-w-[40vw] hidden md:block">
                    {project.name}
                  </h3>
                  <div className="flex flex-col items-start gap-2">
                    <ExportDropdown project={project} compact={isMobile} />
                  </div>
                </div>
              </div>
              <DragOverlayProvider playerRef={playerRef}>
                <PlayerScrubProvider playerRef={playerRef}>
                  {isMobile ? (
                    <MobileEditor
                      playerRef={playerRef}
                      project={project}
                      isRefreshing={isRefreshing}
                      setIsRefreshing={setIsRefreshing}
                      assistantInput={assistantInput}
                      setAssistantInput={setAssistantInput}
                    />
                  ) : (
                    <>
                      <TopPanelV2
                        playerRef={playerRef}
                        active={active}
                        onChange={onChange}
                        folder={folder}
                        setFolder={setFolder}
                        project={project}
                        scenes={scenes}
                        setScenes={setScenes}
                        isProjectScenesRefreshing={isProjectScenesRefreshing}
                        setIsProjectScenesRefreshing={setIsProjectScenesRefreshing}
                        isRefreshing={isRefreshing}
                        setIsRefreshing={setIsRefreshing}
                        assistantInput={assistantInput}
                        setAssistantInput={setAssistantInput}
                      />
                      <PlaybackControls playerRef={playerRef} />
                      {FEATURE_RESIZE_TIMELINE_PANEL && <TimelineResizer />}
                      <TimelineContainer playerRef={playerRef}>
                        <Timeline
                          playerRef={playerRef}
                          isRefreshing={isRefreshing}
                        />
                      </TimelineContainer>
                    </>
                  )}
                  <AutoSave
                    delay={1500}
                    onSave={(modifiedTime) => setLastSaveTime(modifiedTime)}
                  />
                </PlayerScrubProvider>
              </DragOverlayProvider>
            </PreviewSizeProvider>
          </WaitForInitialized>
          <ForceSpecificCursor />
          <DownloadProjectAssets project={project} />
          <DownloadRemoteAssets />
          <UseLocalCachedAssets />
          <Toaster theme="dark" />
        </ContextProvider>
      </TranscriptionMapContext.Provider>
    </div>
  );
}
