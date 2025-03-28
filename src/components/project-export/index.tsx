import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Icon } from "@iconify/react";
import exportService from "@/services/export.service";
import { ProjectClip } from "@/types/project";
import { useToast } from "@/hooks/use-toast";
import { ProgressBar } from "@/components/ui/progress";

interface ProjectExportProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: number;
  projectName: string;
  clips: ProjectClip[];
}

export function ProjectExport({
  isOpen,
  onClose,
  projectId,
  projectName,
  clips,
}: ProjectExportProps) {
  const [format, setFormat] = useState<string>("mp4");
  const [quality, setQuality] = useState<string>("standard");
  const [exporting, setExporting] = useState<boolean>(false);
  const [exportId, setExportId] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("idle");
  const [progress, setProgress] = useState<number>(0);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    let intervalId: NodeJS.Timeout;

    if (exportId) {
      intervalId = setInterval(async () => {
        const exportStatus = await exportService.getExportStatus(exportId);
        setProgress(exportStatus.progress);
        setStatus(exportStatus.status);

        if (exportStatus.status === "completed") {
          setDownloadUrl(exportStatus.url || null);
          setExporting(false);
          toast({
            title: "Export completed",
            description: "Your project has been exported successfully",
          });
          clearInterval(intervalId);
        } else if (exportStatus.status === "failed") {
          setExporting(false);
          toast({
            variant: "destructive",
            title: "Export failed",
            description:
              exportStatus.error || "An error occurred during export",
          });
          clearInterval(intervalId);
        }
      }, 2000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [exportId, toast]);

  const handleExport = async () => {
    if (clips.length === 0) {
      toast({
        variant: "destructive",
        title: "No clips to export",
        description: "Your project doesn't have any clips to export",
      });
      return;
    }

    setExporting(true);
    setStatus("queued");
    setProgress(0);
    setDownloadUrl(null);

    try {
      const id = await exportService.startExport({
        projectId,
        projectName,
        clips,
        format,
        quality,
      });

      setExportId(id);
    } catch (error) {
      console.error("Failed to start export:", error);
      toast({
        variant: "destructive",
        title: "Export failed",
        description: "Failed to start the export process",
      });
      setExporting(false);
    }
  };

  const handleDownload = () => {
    if (downloadUrl) {
      window.open(downloadUrl, "_blank");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md bg-black text-white">
        <DialogHeader>
          <DialogTitle>Export Project</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div>
            <h3 className="text-sm font-medium mb-2">Format</h3>
            <RadioGroup
              value={format}
              onValueChange={setFormat}
              className="space-y-2"
            >
              <div className="flex items-center">
                <RadioGroupItem value="mp4" id="mp4" disabled={exporting} />
                <Label htmlFor="mp4" className="ml-2">
                  MP4
                </Label>
              </div>
              <div className="flex items-center">
                <RadioGroupItem value="mov" id="mov" disabled={exporting} />
                <Label htmlFor="mov" className="ml-2">
                  MOV
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div>
            <h3 className="text-sm font-medium mb-2">Quality</h3>
            <RadioGroup
              value={quality}
              onValueChange={setQuality}
              className="space-y-2"
            >
              <div className="flex items-center">
                <RadioGroupItem
                  value="standard"
                  id="standard"
                  disabled={exporting}
                />
                <Label htmlFor="standard" className="ml-2">
                  Standard (faster)
                </Label>
              </div>
              <div className="flex items-center">
                <RadioGroupItem value="high" id="high" disabled={exporting} />
                <Label htmlFor="high" className="ml-2">
                  High quality (slower)
                </Label>
              </div>
            </RadioGroup>
          </div>

          {exporting && (
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm">
                  {status === "queued"
                    ? "In queue..."
                    : status === "processing"
                      ? "Processing..."
                      : "Completing..."}
                </span>
                <span className="text-sm">{progress}%</span>
              </div>
              <ProgressBar value={progress} />
            </div>
          )}
        </div>

        <DialogFooter className="flex gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={exporting && status !== "completed"}
          >
            Cancel
          </Button>

          {downloadUrl ? (
            <Button
              onClick={handleDownload}
              className="bg-green-500 hover:bg-green-600"
            >
              <Icon icon="bi:download" className="mr-2" />
              Download
            </Button>
          ) : (
            <Button
              onClick={handleExport}
              disabled={exporting}
              className="bg-white text-black hover:bg-gray-200"
            >
              {exporting ? (
                <>
                  <Icon
                    icon="eos-icons:loading"
                    className="mr-2 animate-spin"
                  />
                  Exporting...
                </>
              ) : (
                <>
                  <Icon icon="bi:file-earmark-arrow-down" className="mr-2" />
                  Export
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
