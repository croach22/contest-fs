import { toast } from "@/hooks/use-toast";
import exportService from "@/services/export.service";
import { Project } from "@/types/project";
import { useEffect, useRef, useCallback, useState } from "react";

const useExport = (project: Project) => {
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const pollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef(false); // prevents overlapping requests
  const initialLoaded = useRef(false);

  // clear helper
  const stopPolling = () => {
    if (pollTimer.current) clearTimeout(pollTimer.current);
    pollTimer.current = null;
  };

  useEffect(() => {
    if (isExporting) {
      setExportModalOpen(true);
    }
  }, [isExporting]);

  const handleExport = useCallback(
    async (
      format:
        | "fcp"
        | "premiere"
        | "davinci"
        | "mp4"
        | "fcp-v1"
        | "premiere-v1"
        | "davinci-v1" = "mp4",
    ) => {
      // cancel any older timer that might still be running
      stopPolling();

      setIsExporting(true);
      setProgress(0);
      setDownloadUrl(null);

      try {
        const exportId = await exportService.startExport({
          projectId: project.id,
          format,
        });

        const poll = async () => {
          if (inFlight.current) return; // skip if previous call still running
          inFlight.current = true;

          try {
            const { status, progress, downloadUrl } =
              await exportService.getExportStatus(exportId);

            setProgress(progress);

            if (status === "completed" && downloadUrl) {
              stopPolling();
              setDownloadUrl(downloadUrl);

              // trigger browser download
              const a = document.createElement("a");
              a.href = downloadUrl;
              a.download = "";
              a.style.display = "none";
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);

              toast({
                title: "Export completed",
                description: "Your project has been exported successfully.",
              });
              setIsExporting(false);
            } else if (status === "failed") {
              stopPolling();
              setIsExporting(false);
              setExportModalOpen(false);
              toast({
                title: "Export failed",
                description: "There was an error exporting your project.",
              });
            } else {
              // keep polling
              pollTimer.current = setTimeout(poll, 3000);
            }
          } catch (err) {
            stopPolling();
            setIsExporting(false);
            setProgress(null);
            setDownloadUrl(null);
            setExportModalOpen(false);
            toast({
              title: "Export status check failed",
              description: "There was an error checking the export status.",
            });
            console.error(
              `Failed to check export status: ${
                err instanceof Error ? err.message : "Unknown error"
              }`,
            );
          } finally {
            inFlight.current = false;
          }
        };

        poll(); // kick off first check
      } catch (err) {
        console.error("Error on init export:", err);
        toast({
          title: "Export initialization failed",
          description: "There was an error initializing the export.",
        });
        setIsExporting(false);
      }
    },
    [project.id],
  );

  const cancelExport = useCallback(() => {
    stopPolling();
    setIsExporting(false);
    setProgress(null);
    setDownloadUrl(null);
    inFlight.current = false;
  }, []);

  useEffect(() => {
    // timeout 5 seconds to let the autosave complete
    if (!initialLoaded.current) {
      initialLoaded.current = true;
      return;
    }
    setTimeout(() => {
      setDownloadUrl(null);
      setProgress(null);
      setIsExporting(false);
      pollTimer.current = null;
    }, 5000);
  }, [project.project_tracks]);

  // make sure there’s no orphan timer if component unmounts
  useEffect(() => stopPolling, []);

  return {
    handleExport,
    isExporting,
    progress,
    downloadUrl,
    cancelExport,
    exportModalOpen,
    setExportModalOpen,
  };
};

export default useExport;
