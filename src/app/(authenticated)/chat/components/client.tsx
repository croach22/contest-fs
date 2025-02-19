"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DotLoader } from "@/components/loader/dotLoader";
import conversationService from "@/services/conversation.service";
import { useEffect, useState } from "react";
import { ConversationMessage } from "@/services/conversation.service";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import apiService from "@/services/api.service";

interface ChatClientProps {
  initialToken: string;
}

// Hardcode for testing purposes
const CONVERSATION_ID = "5d628f92-73cb-4d6e-b2ba-cad584203af2";

export const ChatClient: React.FC<ChatClientProps> = ({ initialToken }) => {
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  useEffect(() => {
    const loadInitialMessages = async () => {
      try {
        apiService.setAuthToken(initialToken);
        const initialMessages =
          await conversationService.getConversationMessages(CONVERSATION_ID);
        if (initialMessages) {
          setMessages(initialMessages);
        }
      } catch (error) {
        console.error("Error loading messages:", error);
      } finally {
        setIsInitialLoading(false);
      }
    };

    loadInitialMessages();
  }, [initialToken]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    // Add user message
    const userMessage: ConversationMessage = { role: "user", content: input };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");
    setIsLoading(true);

    try {
      // Create a placeholder for assistant's message
      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      await conversationService.streamConversation(
        CONVERSATION_ID,
        updatedMessages,
        {
          onMessage: (content: string) => {
            try {
              setMessages((prev) => {
                const newMessages = [...prev];
                const lastMessage = newMessages[newMessages.length - 1];
                lastMessage.content += content;
                return newMessages;
              });
            } catch (e) {
              console.error("Error parsing LangChain message:", e);
            }
          },
          onError: (error) => {
            console.error("Chat error:", error);
            setMessages((prev) => [
              ...prev.slice(0, -1),
              {
                role: "assistant",
                content: "Sorry, an error occurred. Please try again.",
              },
            ]);
            setIsLoading(false);
          },
          onComplete: () => {
            setIsLoading(false);
          },
        },
      );
    } catch (error) {
      console.error("Chat error:", error);
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-black">
      <div className="flex-1 space-y-4 p-4 md:p-8">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-white">Chat</h1>
        </div>
        {isInitialLoading ? (
          <DotLoader fullHeight />
        ) : (
          <div className="space-y-4">
            {messages.map((message, index) => (
              <div
                key={index}
                className={cn(
                  "flex w-full",
                  message.role === "user" ? "justify-end" : "justify-start",
                )}
              >
                <div
                  className={cn(
                    "max-w-[80%] rounded-2xl px-4 py-2",
                    message.role === "user"
                      ? "bg-blue-600 text-white rounded-tr-none"
                      : "bg-[#242424] text-white rounded-tl-none",
                  )}
                >
                  <div className="prose prose-invert break-words">
                    {message.role === "assistant" ? (
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {message.content}
                      </ReactMarkdown>
                    ) : (
                      message.content
                    )}
                  </div>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex w-full justify-start">
                <DotLoader dotClassName="h-2 w-2" />
              </div>
            )}
          </div>
        )}
      </div>

      <div className="border-t border-[#393939] p-4">
        <form
          onSubmit={handleSubmit}
          className="flex items-center justify-between gap-2"
        >
          <Input
            value={input}
            onChange={handleInputChange}
            placeholder="Type your message..."
            className="flex-1 bg-[#242424] border-[#393939] text-white placeholder:text-gray-400"
          />
          <Button
            type="submit"
            disabled={isLoading}
            className="bg-white text-black hover:bg-gray-200"
          >
            Send
          </Button>
        </form>
      </div>
    </div>
  );
};
