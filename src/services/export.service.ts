import apiService from "./api.service";

interface ExportParams {
  projectId: number;
  projectName: string;
  clips: ProjectClip[];
  format: string;
  quality: string;
}

interface ExportStatus {
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'not_found';
  progress: number;
  url?: string;
  error?: string;
}

class ExportService {
  async startExport(params: ExportParams): Promise<string> {
    const res = await apiService.post<{ exportId: string }>('exports', params);
    return res.data?.exportId || '';
  }

  async getExportStatus(exportId: string): Promise<ExportStatus> {
    const res = await apiService.get<ExportStatus>(`exports/${exportId}`);
    return res.data || { status: 'not_found', progress: 0 };
  }
}

const exportService = new ExportService();
export default exportService;