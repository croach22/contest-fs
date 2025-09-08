"use client";
import React, { useRef } from "react";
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
import { TimelineResizer } from "@/components/nle-editor/editor/timeline-resizer";
import { Timeline } from "@/components/nle-editor/editor/timeline/timeline";
import { TimelineContainer } from "@/components/nle-editor/editor/timeline/timeline-container";
import { TimelineSizeProvider } from "@/components/nle-editor/editor/timeline/timeline-size-provider";
import { useElementSize } from "@/components/nle-editor/editor/utils/use-element-size";
import { timelineContainerRef } from "@/components/nle-editor/editor/utils/restore-scroll-after-zoom";
import { DragOverlayProvider } from "@/components/nle-editor/editor/drag-overlay-provider";
import { WaitForInitialized } from "@/components/nle-editor/editor/wait-for-initialized";
import { AutoSave } from "@/components/nle-editor/editor/auto-save";
import "@/components/nle-editor/editor/editor-starter.css";
import TopPanelV2, { type V2Tab } from "./top-panel-v2";
import Link from "next/link";
import ClikLogo from "@/components/icon/clicklogo";
import { ChevronLeft } from "lucide-react";
import type { Album } from "@/types/album";
import type { Project } from "@/types/project";

export default function EditorV2({ active, onChange, folder, project }: { active: V2Tab; onChange: (t: V2Tab) => void; folder: Album; project: Project; }) {
  const playerRef = useRef<PlayerRef | null>(null);
  const timelineContainerSize = useElementSize(timelineContainerRef, { triggerOnWindowResize: true });
  const containerWidth = timelineContainerSize?.width ?? null;

  const header = (
    <div className="flex items-center justify-between w-full">
      <Link className="flex items-baseline gap-2" href={"/projects"}>
        <ChevronLeft className="size-5 text-neutral-100" />
        <ClikLogo className="h-7 w-20" />
      </Link>
      <div className="flex items-center gap-4">
        <div className="text-xs text-neutral-400 hidden md:block">
          Auto saved on {new Date(project.modified_time).toLocaleString()}
        </div>
        <h3 className="font-semibold text-white truncate max-w-[40vw]">{project.name}</h3>
        <div className="hidden items-center gap-2" aria-hidden>
          <div className="flex gap-1">
            <button className="h-8 w-8 rounded bg-neutral-800" />
            <button className="h-8 w-8 rounded bg-neutral-800" />
            <button className="h-8 w-8 rounded bg-neutral-800" />
          </div>
          <button className="h-8 w-8 rounded bg-neutral-800" />
          <div className="flex gap-1">
            <button className="h-8 w-8 rounded bg-neutral-800" />
            <button className="h-8 w-8 rounded bg-neutral-800" />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="bg-editor-starter-bg flex h-screen w-screen flex-col items-center justify-between">
      <ContextProvider>
        <WaitForInitialized>
          <PreviewSizeProvider>
            <ActionRow playerRef={playerRef} headerLeft={header} />
            <DragOverlayProvider playerRef={playerRef}>
              <TimelineSizeProvider containerWidth={containerWidth}>
                <TopPanelV2 playerRef={playerRef} active={active} onChange={onChange} folder={folder} project={project} />
                <PlaybackControls playerRef={playerRef} />
                {FEATURE_RESIZE_TIMELINE_PANEL && <TimelineResizer />}
                <AutoSave delay={1500} />
                <TimelineContainer playerRef={playerRef} provideOverlay={false}>
                  <Timeline playerRef={playerRef} />
                </TimelineContainer>
              </TimelineSizeProvider>
            </DragOverlayProvider>
          </PreviewSizeProvider>
        </WaitForInitialized>
        <ForceSpecificCursor />
        <DownloadRemoteAssets />
        <UseLocalCachedAssets />
        <Toaster theme="dark" />
      </ContextProvider>
    </div>
  );
}
