import { useCallback, useEffect, useRef, useState } from "react";
import { usePostHogTracking } from "@/context/posthog.context";
import { toast } from "@/hooks/use-toast";
import exportService from "@/services/export.service";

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

export type XmlExportFormat = "premiere" | "fcp" | "davinci";

export const useXmlExport = ({ projectId }: { projectId?: number } = {}) => {
  const { trackExportCompleted } = usePostHogTracking();
  const [isXmlExporting, setIsXmlExporting] = useState(false);
  const xmlExportTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const xmlExportInFlight = useRef(false);
  const isMounted = useRef(true);
  const exportStartTime = useRef<number | null>(null);

  const clearXmlTimeout = useCallback(() => {
    if (xmlExportTimeout.current) {
      clearTimeout(xmlExportTimeout.current);
      xmlExportTimeout.current = null;
    }
  }, []);

  const setXmlExportingSafe = useCallback((value: boolean) => {
    if (isMounted.current) {
      setIsXmlExporting(value);
    }
  }, []);

  useEffect(() => {
    return () => {
      isMounted.current = false;
      clearXmlTimeout();
    };
  }, [clearXmlTimeout]);

  const resolveProjectId = useCallback(() => {
    if (projectId != null) {
      return projectId;
    }

    return getProjectIdFromLocation();
  }, [projectId]);

  const startXmlExport = useCallback(
    async (format: XmlExportFormat) => {
      if (isXmlExporting) {
        return;
      }

      const resolvedProjectId = resolveProjectId();
      if (resolvedProjectId == null) {
        toast({
          title: "Export initialization failed",
          description: "Could not determine the project ID for export.",
        });
        return;
      }

      clearXmlTimeout();
      setXmlExportingSafe(true);
      exportStartTime.current = Date.now();

      try {
        const exportId = await exportService.startExport({
          projectId: resolvedProjectId,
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

              // Track XML export completion in PostHog
              const exportTimeSeconds = exportStartTime.current
                ? (Date.now() - exportStartTime.current) / 1000
                : undefined;
              trackExportCompleted(
                format,
                resolvedProjectId,
                exportTimeSeconds,
              );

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
              exportStartTime.current = null;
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
    [
      clearXmlTimeout,
      isXmlExporting,
      resolveProjectId,
      setXmlExportingSafe,
      trackExportCompleted,
    ],
  );

  return {
    startXmlExport,
    isXmlExporting,
  };
};
