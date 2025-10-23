import apiService from "./api.service";
import { ExportInfo } from "@/utils/export.helpers";

export interface ExportParams {
  projectId: number;
  format:
    | "mp4"
    | "premiere"
    | "fcp"
    | "davinci"
    | "premiere-v1"
    | "fcp-v1"
    | "davinci-v1";
  projectName?: string;
  hash?: string;
  clips?: ProjectClip[];
}

export interface ProjectClip {
  id: number;
  asset_id: number;
  url: string;
  position: number;
  start_time: number;
  end_time: number;
  overview?: string;
}

interface StartExportResponse {
  message: string;
  exportId: string;
  status: "queued" | "processing" | "completed" | "failed" | "not_found";
  estimatedTime: string;
  project?: {
    id: number;
    name: string;
    clips: ProjectClip[];
  };
}

export interface ExportStatus {
  exportId: string;
  status: "queued" | "processing" | "completed" | "failed" | "not_found";
  progress: number;
  downloadUrl?: string;
  error?: string;
}

type ApiError = {
  response?: {
    status: number;
  };
};

class ExportService {
  /**
   * Starts a project video export process
   */
  async startExport(params: ExportParams): Promise<string> {
    try {
      console.log("Starting export with params:", params);

      const res = await apiService.get<StartExportResponse>(
        `projects/${params.projectId}/export`,
        {
          format: params.format,
        },
      );

      if (res.error || !res.data?.exportId) {
        console.error("[EXPORT ERROR] Full response:", res);
        throw new Error(res.error || "No export ID returned from server");
      }

      return res.data.exportId;
    } catch (error) {
      console.error("Error starting export:", error);
      throw error;
    }
  }

  /**
   * Gets the current status of an export job
   */
  async getExportStatus(exportId: string): Promise<ExportStatus> {
    try {
      const res = await apiService.get<ExportStatus>(
        `projects/exports/${exportId}`,
      );

      return {
        exportId: res.data?.exportId || "",
        status: res.data?.status ?? "not_found",
        progress: res.data?.progress ?? 0,
        downloadUrl: res.data?.downloadUrl || "",
        error: res.data?.error ?? "",
      };
    } catch (error) {
      console.error("Error getting export status:", error);

      if ((error as ApiError)?.response?.status === 404) {
        return {
          exportId,
          status: "not_found",
          progress: 0,
        };
      }

      throw error;
    }
  }

  /**
   * Gets the exports for a project
   */
  async getProjectExports(projectId: number): Promise<ExportInfo[]> {
    try {
      const res = await apiService.get<{ exports: ExportInfo[] }>(
        `projects/${projectId}/exports`,
      );

      if (res.error) {
        console.error("[GET EXPORTS ERROR]", res);
        throw new Error(res.error);
      }

      return res.data?.exports || [];
    } catch (error) {
      console.error("Error getting project exports:", error);
      throw error;
    }
  }

  /**
   * Waits for export completion, checking at regular intervals
   */
  async waitForExportCompletion(
    exportId: string,
    interval: number = 3000,
    timeout: number = 30 * 60 * 1000,
  ): Promise<ExportStatus> {
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
      const status = await this.getExportStatus(exportId);

      if (status.status === "completed" || status.status === "failed") {
        return status;
      }

      await new Promise((resolve) => setTimeout(resolve, interval));
    }

    throw new Error("Export timed out");
  }
}

const exportService = new ExportService();
export default exportService;
