import React, { useState } from "react";
import { RadioGroupItem } from "./radio-group-item";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import exportService from "@/services/export.service";

export function RadioGroup({
  value,
  onValueChange,
  className,
  children,
}: {
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      {React.Children.map(children, (child) =>
        React.isValidElement<{
          value: string;
          onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
          checked?: boolean;
        }>(child)
          ? React.cloneElement(child, {
              onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
                onValueChange(e.target.value),
              checked: child.props.value === value,
            })
          : child,
      )}
    </div>
  );
}

export function ExportOptions({ projectId }: { projectId: number }) {
  const [quality, setQuality] = useState("high");
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    try {
      setIsExporting(true);
      await exportService.startExport({
        projectId,
        format: "mp4",
        quality,
      });
    } catch (error) {
      console.error("Error starting export:", error);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label>Video Quality</Label>
        <RadioGroup
          value={quality}
          onValueChange={setQuality}
          className="flex flex-col space-y-1"
        >
          <RadioGroupItem value="high" id="high" label="High Quality" />
          <RadioGroupItem value="medium" id="medium" label="Medium Quality" />
        </RadioGroup>
      </div>

      <Button onClick={handleExport} disabled={isExporting}>
        {isExporting ? "Exporting..." : "Export as MP4"}
      </Button>
    </div>
  );
}
