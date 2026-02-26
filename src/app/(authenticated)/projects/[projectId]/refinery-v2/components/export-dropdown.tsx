"use client";

import { useCallback, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Icon } from "@iconify/react";
import type { Project } from "@/types/project";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import {
  useWriteContext,
  useCurrentStateAsRef,
} from "@/components/nle-editor/editor/utils/use-context";
import { getCompositionDuration } from "@/components/nle-editor/editor/utils/get-composition-duration";
import { triggerLambdaRender } from "@/components/nle-editor/editor/rendering/render-state";
import { useXmlExport } from "@/components/nle-editor/editor/rendering/use-xml-export";
import { usePostHogTracking } from "@/context/posthog.context";

export const ExportDropdown = ({
  project,
  compact = false,
}: {
  project: Project;
  compact?: boolean;
}) => {
  const [exportSelectOpen, setExportSelectOpen] = useState(false);
  const [isVideoExporting, setIsVideoExporting] = useState(false);
  const { setState } = useWriteContext();
  const stateRef = useCurrentStateAsRef();
  const { trackExportStarted } = usePostHogTracking();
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

    // Track export started
    trackExportStarted("mp4", project.name, project.id);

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
        projectName: project.name,
      });
      toast({
        title: "Export started",
        description: "Export started. Track progress in the tasks panel.",
      });
    } catch (err) {
      toast({
        title: "Export failed",
        description: "There was an error starting the export. Please retry.",
      });
      // eslint-disable-next-line no-console
      console.error("Error triggering render:", err);
    } finally {
      setIsVideoExporting(false);
    }
  }, [
    isVideoExporting,
    project.id,
    project.name,
    setState,
    stateRef,
    trackExportStarted,
  ]);

  const handleXmlExport = useCallback(
    (format: "premiere" | "davinci" | "fcp") => {
      // Track XML export started
      trackExportStarted(format, project.name, project.id);

      setExportSelectOpen(false);
      void startXmlExport(format);
    },
    [trackExportStarted, project.name, project.id, startXmlExport],
  );

  const isAnyExporting = isVideoExporting || isXmlExporting;

  return (
    <DropdownMenu open={exportSelectOpen} onOpenChange={setExportSelectOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          size="sm"
          className="bg-white text-black px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1 hover:bg-neutral-100 transition-colors disabled:cursor-not-allowed disabled:opacity-70"
          disabled={isAnyExporting}
          title={compact ? (isAnyExporting ? "Exporting..." : "Export") : undefined}
        >
          <Icon
            icon={
              isAnyExporting ? "lucide:loader-2" : "bi:file-earmark-arrow-down"
            }
            className={`size-4 ${isAnyExporting ? "animate-spin" : ""}`}
          />
          {!compact && (isAnyExporting ? "Exporting..." : "Export")}
          {!compact && <ChevronDown className="size-4" />}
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
