import exportService from "@/services/export.service";
import { ExportStatus } from "@/services/export.service";

export interface ExportInfo {
  id: string;
  format: string;
  quality: string;
  status: string;
  progress: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * status of the active export
 */
export const getActiveExport = async (
  projectId: number,
): Promise<{ exportId: string; status: ExportStatus } | null> => {
  const savedExportId = localStorage.getItem(`export_${projectId}`);

  if (savedExportId) {
    try {
      const status = await exportService.getExportStatus(savedExportId);
      return { exportId: savedExportId, status };
    } catch {
      console.warn("Saved export ID not found, fetching project exports...");
      clearExportFromLocalStorage(projectId);
    }
  }

  const exports = await exportService.getProjectExports(projectId);

  const activeExport = exports.find((exp) =>
    ["processing", "queued", "completed"].includes(exp.status),
  );

  if (activeExport) {
    localStorage.setItem(`export_${projectId}`, activeExport.id);
    const status = await exportService.getExportStatus(activeExport.id);
    return { exportId: activeExport.id, status };
  }

  return null;
};

/**
 * export history for a project
 */
export const getProjectExports = async (
  projectId: number,
): Promise<ExportInfo[]> => {
  try {
    return await exportService.getProjectExports(projectId);
  } catch (error) {
    console.error("Error getting project exports:", error);
    throw error;
  }
};

export const clearExportFromLocalStorage = (projectId: number): void => {
  localStorage.removeItem(`export_${projectId}`);
};
