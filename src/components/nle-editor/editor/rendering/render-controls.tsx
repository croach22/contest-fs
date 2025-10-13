import React, { useState } from "react";
import { toast } from "@/hooks/use-toast";
import exportService from "@/services/export.service";
import { FEATURE_RENDERING_CODEC_SELECTOR } from "../flags";
import { InspectorLabel } from "../inspector/components/inspector-label";
import { InspectorSection } from "../inspector/components/inspector-section";
import { getCompositionDuration } from "../utils/get-composition-duration";
import { useCurrentStateAsRef, useWriteContext } from "../utils/use-context";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../select";
import { CodecOption, CodecSelector } from "./codec-selector";
import { triggerLambdaRender } from "./render-state";
import { TriggerRenderButton } from "./trigger-render-button";

type ExportType = "video" | "premiere" | "fcp" | "davinci";

const PROJECT_PATH_REGEX = /\/projects\/([^/]+)/;

const getProjectIdFromLocation = (): number | null => {
  if (typeof window === "undefined") {
    return null;
  }

  const match = RegExp(PROJECT_PATH_REGEX).exec(window.location.pathname);
  if (!match) {
    return null;
  }

  try {
    const decoded = decodeURIComponent(match[1]);
    const numeric = Number.parseInt(decoded, 10);
    return Number.isNaN(numeric) ? null : numeric;
  } catch {
    return null;
  }
};

export const RenderControls: React.FC = () => {
  const { setState } = useWriteContext();
  const state = useCurrentStateAsRef();
  const [selectedCodec, setSelectedCodec] = useState<CodecOption>("h264");
  const [exportType, setExportType] = useState<ExportType>("video");
  const [isXmlExporting, setIsXmlExporting] = useState(false);
  const xmlExportTimeout = React.useRef<ReturnType<
    typeof setTimeout
  > | null>(null);
  const xmlExportInFlight = React.useRef(false);
  const isMounted = React.useRef(true);

  const clearXmlTimeout = React.useCallback(() => {
    if (xmlExportTimeout.current) {
      clearTimeout(xmlExportTimeout.current);
      xmlExportTimeout.current = null;
    }
  }, []);

  const setXmlExportingSafe = React.useCallback(
    (value: boolean) => {
      if (isMounted.current) {
        setIsXmlExporting(value);
      }
    },
    [setIsXmlExporting],
  );

  React.useEffect(() => {
    return () => {
      isMounted.current = false;
      clearXmlTimeout();
    };
  }, [clearXmlTimeout]);

  const startXmlExport = React.useCallback(
    async (format: "premiere" | "fcp" | "davinci") => {
      if (isXmlExporting) {
        return;
      }

      const projectId = getProjectIdFromLocation();
      if (projectId === null) {
        toast({
          title: "Export initialization failed",
          description: "Could not determine the project ID for export.",
        });
        return;
      }

      clearXmlTimeout();
      setXmlExportingSafe(true);

      try {
        const exportId = await exportService.startExport({
          projectId,
          format,
        });

        const poll = async () => {
          if (!isMounted.current) {
            return;
          }

          if (xmlExportInFlight.current) {
            return;
          }

          xmlExportInFlight.current = true;

          try {
            const { status, downloadUrl } =
              await exportService.getExportStatus(exportId);

            if (status === "completed" && downloadUrl) {
              clearXmlTimeout();

              if (typeof window !== "undefined") {
                const anchor = document.createElement("a");
                anchor.href = downloadUrl;
                anchor.download = "";
                anchor.style.display = "none";
                document.body.appendChild(anchor);
                anchor.click();
                document.body.removeChild(anchor);
              }

              toast({
                title: "Export completed",
                description: "Your project has been exported successfully.",
              });

              setXmlExportingSafe(false);
              return;
            }

            if (status === "failed" || status === "not_found") {
              clearXmlTimeout();
              toast({
                title: "Export failed",
                description: "There was an error exporting your project.",
              });
              setXmlExportingSafe(false);
              return;
            }

            xmlExportTimeout.current = setTimeout(() => {
              void poll();
            }, 3000);
          } catch (err) {
            clearXmlTimeout();
            toast({
              title: "Export status check failed",
              description: "There was an error checking the export status.",
            });
            // eslint-disable-next-line no-console
            console.error(
              `Failed to check export status: ${
                err instanceof Error ? err.message : "Unknown error"
              }`,
            );
            setXmlExportingSafe(false);
          } finally {
            xmlExportInFlight.current = false;
          }
        };

        void poll();
      } catch (err) {
        clearXmlTimeout();
        toast({
          title: "Export initialization failed",
          description: "There was an error initializing the export.",
        });
        // eslint-disable-next-line no-console
        console.error("Error on init export:", err);
        setXmlExportingSafe(false);
      }
    },
    [clearXmlTimeout, isXmlExporting, setXmlExportingSafe],
  );

  const onClick = React.useCallback(async () => {
    if (exportType === "video") {
      const {
        assets,
        tracks,
        items,
        compositionHeight,
        compositionWidth,
        fps,
      } = state.current!.undoableState;

      const durationInFrames = getCompositionDuration(Object.values(items));

      await triggerLambdaRender({
        compositionHeight,
        compositionWidth,
        compositionDurationInSeconds: durationInFrames / fps,
        setState,
        tracks,
        assets,
        items,
        codec: selectedCodec,
      });
      return;
    }

    await startXmlExport(exportType);
  }, [exportType, selectedCodec, setState, startXmlExport, state]);

  const buttonLabel = React.useMemo(() => {
    if (exportType === "premiere") {
      return isXmlExporting
        ? "Exporting Premiere XML..."
        : "Export Premiere XML";
    }

    if (exportType === "fcp") {
      return isXmlExporting
        ? "Exporting Final Cut Pro XML..."
        : "Export Final Cut Pro XML";
    }

    if (exportType === "davinci") {
      return isXmlExporting
        ? "Exporting Davinci XML..."
        : "Export Davinci XML";
    }

    return "Render video";
  }, [exportType, isXmlExporting]);

  return (
    <InspectorSection>
      <InspectorLabel>Export</InspectorLabel>
      <div className="h-2"></div>
      <div className="w-full">
        <div className="mb-3">
          <ExportTypeSelector
            value={exportType}
            onValueChange={setExportType}
          />
        </div>
        {exportType === "video" && FEATURE_RENDERING_CODEC_SELECTOR ? (
          <div className="mb-3">
            <CodecSelector
              value={selectedCodec}
              onValueChange={setSelectedCodec}
            />
          </div>
        ) : null}
        <TriggerRenderButton
          onTrigger={onClick}
          disabled={isXmlExporting}
          label={buttonLabel}
        />
      </div>
    </InspectorSection>
  );
};

const ExportTypeSelector: React.FC<{
  value: ExportType;
  onValueChange: (value: ExportType) => void;
}> = ({ value, onValueChange }) => {
  return (
    <Select
      value={value}
      onValueChange={(val) => onValueChange(val as ExportType)}
    >
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Select export type" />
      </SelectTrigger>
      <SelectContent className="w-full">
        <SelectItem value="video">
          <span className="text-xs text-neutral-300">Render Video</span>
        </SelectItem>
        <SelectItem value="premiere">
          <span className="text-xs text-neutral-300">Premiere XML</span>
        </SelectItem>
        <SelectItem value="fcp">
          <span className="text-xs text-neutral-300">Final Cut Pro XML</span>
        </SelectItem>
        <SelectItem value="davinci">
          <span className="text-xs text-neutral-300">Davinci XML</span>
        </SelectItem>
      </SelectContent>
    </Select>
  );
};
