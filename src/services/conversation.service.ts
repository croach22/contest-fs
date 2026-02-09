import { ENDPOINTS } from "@/app/api/config/endpoints";
import apiService, { ApiResponse } from "./api.service";
import { SearchMode } from "@/types/search";
import { UndoableState } from "@/components/nle-editor/editor/state/types";

export type Conversation = {
  id: string;
  user_id: number;
  project_id: number;
  name: string;
  created_time: string;
  modified_time: string;
};

export type ConversationMessage = {
  id?: string;
  role: "user" | "assistant";
  content: string;
  message_type:
    | "user_message"
    | "video_outline"
    | "video_state_update"
    | "question_answer"
    | "error";
  created_time?: string;
  remotion_metadata?: UndoableState;
};

type ConversationStreamCallbacks = {
  onMessage: (message: ConversationMessage) => void;
  onError: (error: string) => void;
  onComplete: () => void;
};

type CreateConversation = {
  projectId: number;
  name?: string;
};

export type VideoOutlineClip = {
  id: string;
  fileId: number;
  start_time: number;
  end_time: number;
  overview: string;
  description: string;
  searchMode: SearchMode;
  filename: string;
  variants: unknown;
  fileSizeBytes: number;
};

export type VideoOutline = {
  overview: string;
  title: string;
  clips: Array<VideoOutlineClip>;
};

class ConversationService {
  async createConversation(
    conversationData: CreateConversation,
  ): Promise<ApiResponse<Conversation>> {
    const res = await apiService.post<Conversation>(
      ENDPOINTS.CONVERSATION,
      conversationData,
    );
    return res;
  }

  async getConversations(projectId: number) {
    const res = await apiService.get<Conversation[]>(
      `${ENDPOINTS.CONVERSATION}?projectId=${projectId}`,
    );
    return res.data;
  }

  async getConversationMessages(conversationId: string) {
    const res = await apiService.get<ConversationMessage[]>(
      `${ENDPOINTS.CONVERSATION}/${conversationId}/messages`,
    );
    return res.data;
  }

  async createConversationMessage(
    conversationId: string,
    messages: ConversationMessage[],
  ) {
    const res = await apiService.post<ConversationMessage>(
      `${ENDPOINTS.CONVERSATION}/${conversationId}/messages`,
      { messages: messages },
    );
    return res.data;
  }

  async updateConversationMessage(
    conversationId: string,
    messages: ConversationMessage[],
  ) {
    const res = await apiService.put<ConversationMessage>(
      `${ENDPOINTS.CONVERSATION}/${conversationId}/messages`,
      { messages: messages },
    );
    return res.data;
  }

  async streamWelcomeMessage(
    conversationId: string,
    callbacks: ConversationStreamCallbacks,
  ): Promise<void> {
    return apiService.streamApi(
      "POST",
      `${ENDPOINTS.CONVERSATION}/${conversationId}/welcome-message`,
      callbacks.onMessage,
      callbacks.onError,
      callbacks.onComplete,
    );
  }

  parseVideoOutline(message: ConversationMessage): VideoOutline | null {
    if (message.message_type !== "video_outline") return null;
    try {
      const outline = JSON.parse(message.content) as VideoOutline;
      return outline;
    } catch (error) {
      console.error("Error parsing video outline:", error);
      return null;
    }
  }
}

const conversationService = new ConversationService();
export default conversationService;
