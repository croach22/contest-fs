import { ENDPOINTS } from "@/app/api/config/endpoints";
import apiService from "./api.service";
import { SearchMode } from "@/types/search";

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
  outline?: VideoOutline;
  created_time?: string;
};

type ConversationStreamCallbacks = {
  onMessage: (content: string) => void;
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
  search_mode: SearchMode;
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
  async createConversation(conversationData: CreateConversation) {
    const res = await apiService.post<Conversation>(
      ENDPOINTS.CONVERSATION,
      conversationData,
    );
    return res.data;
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

  /**
   * Stream chat messages using Server-Sent Events
   */
  async streamConversation(
    conversationId: string,
    messages: ConversationMessage[],
    callbacks: ConversationStreamCallbacks,
  ): Promise<void> {
    return apiService.streamApi(
      "POST",
      `${ENDPOINTS.CONVERSATION}/${conversationId}/stream`,
      callbacks.onMessage,
      callbacks.onError,
      callbacks.onComplete,
      {
        body: { messages },
      },
    );
  }
}

const conversationService = new ConversationService();
export default conversationService;
