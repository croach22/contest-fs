import { ENDPOINTS } from '@/app/api/config/endpoints';
import apiService, { ApiResponse } from './api.service';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatStreamCallbacks {
  onMessage: (content: string) => void;
  onError: (error: string) => void;
  onComplete: () => void;
}

class ChatService {
  /**
   * Stream chat messages using Server-Sent Events
   */
    public async streamChat(
      messages: ChatMessage[],
      callbacks: ChatStreamCallbacks
    ): Promise<void> {
      return apiService.streamApi('POST', 
        ENDPOINTS.CONVERSATION,
        callbacks.onMessage,
        callbacks.onError,
        callbacks.onComplete, {
        body: { messages },
      });
    }

  /**
   * Get chat history if available
   * Note: Implement this if your API supports chat history
   */
  // public async getChatHistory(): Promise<ApiResponse<ChatMessage[]>> {
  //   return apiService.get<ChatMessage[]>(this.CHAT_ENDPOINT);
  // }
}

const chatService = new ChatService();
export default chatService; 