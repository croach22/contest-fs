import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import exportService from "@/services/export.service";

export function ExportOptions({ projectId }: { projectId: number }) {
  const [quality, setQuality] = useState("high");
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    try {
      setIsExporting(true);
      await exportService.startExport({
        projectId,
        format: "mp4",
        quality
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
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="high" id="high" />
            <Label htmlFor="high">High Quality</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="medium" id="medium" />
            <Label htmlFor="medium">Medium Quality</Label>
          </div>
        </RadioGroup>
      </div>

      <Button 
        onClick={handleExport}
        disabled={isExporting}
      >
        {isExporting ? "Exporting..." : "Export as MP4"}
      </Button>
    </div>
  );
}