import { ENDPOINTS } from "@/app/api/config/endpoints";
import apiService from "./api.service";
import { Brief } from "@/types/brief";

type BriefStreamCallbacks = {
  onMessage: (message: string) => void;
  onError: (error: string) => void;
  onComplete: () => void;
};

class BriefService {
  async getBrief(projectId: number): Promise<Brief | null> {
    const res = await apiService.get<Brief>(
      `${ENDPOINTS.BRIEF}?project_id=${projectId}`,
    );
    return res.data || null;
  }

  async generateBrief(briefData: Brief, callbacks: BriefStreamCallbacks) {
    return apiService.streamApi(
      "POST",
      `${ENDPOINTS.BRIEF}/generate`,
      callbacks.onMessage,
      callbacks.onError,
      callbacks.onComplete,
      {
        body: briefData,
      },
    );
  }

  async submitBrief(briefData: {
    project_id: number;
    user_prompt: string;
  }): Promise<Brief | null> {
    const res = await apiService.post<Brief>(
      `${ENDPOINTS.BRIEF}/submit`,
      briefData,
    );
    console.log("submitBrief response:", res.data);
    return res.data || null;
  }
}

const briefService = new BriefService();
export default briefService;
