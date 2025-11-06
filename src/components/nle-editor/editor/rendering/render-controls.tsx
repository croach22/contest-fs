import React, { useState } from "react";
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
import { useXmlExport } from "./use-xml-export";

type ExportType = "video" | "premiere" | "fcp" | "davinci";

export const RenderControls: React.FC = () => {
  const { setState } = useWriteContext();
  const state = useCurrentStateAsRef();
  const [selectedCodec, setSelectedCodec] = useState<CodecOption>("h264");
  const [exportType, setExportType] = useState<ExportType>("video");
  const { startXmlExport, isXmlExporting } = useXmlExport();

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
      return isXmlExporting ? "Exporting Davinci XML..." : "Export Davinci XML";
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
