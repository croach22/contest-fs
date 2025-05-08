"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DotLoader } from "@/components/loader/dotLoader";
import React, { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import conversationService, {
  Conversation,
  ConversationMessage,
  VideoOutline,
} from "@/services/conversation.service";
import { Project, ProjectClip } from "@/types/project";
import { Album } from "@/types/album";
import { useAuthContext } from "@/context/auth.context";
import Outline from "./outline";
import { FilmIcon } from "lucide-react";

interface ChatPageProps {
  nextStep?: () => void;
  project: Project;
  setClips: (clips: ProjectClip[]) => void;
  folder: Album;
}

export const ChatPage: React.FC<ChatPageProps> = ({
  project,
  setClips,
  nextStep,
}) => {
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [conversation, setConversation] = useState<Conversation | undefined>();

  const { organizationDetails } = useAuthContext();

  useEffect(() => {
    if (!organizationDetails?.id) return;
    const loadInitialMessages = async () => {
      try {
        // Fetch or create the initial conversation for the project
        const conversations = await conversationService.getConversations(
          project.id,
        );
        let selectedConversation: Conversation | undefined;
        if (!conversations || conversations.length === 0) {
          selectedConversation = await conversationService.createConversation({
            projectId: project.id,
            name: "Chat",
          });
        } else {
          selectedConversation = conversations[0];
          const messages = await conversationService.getConversationMessages(
            conversations[0].id,
          );
          if (messages) {
            // map assistant messages content to object
            setMessages(
              messages.map((message) => {
                if (message.role === "assistant") {
                  const content = JSON.parse(message.content);
                  return {
                    ...message,
                    content: "",
                    outline: content,
                  };
                }

                return message;
              }),
            );
          }
        }

        if (!selectedConversation) return;
        setConversation(selectedConversation);
      } catch (error) {
        console.error("Error loading messages:", error);
      } finally {
        setIsInitialLoading(false);
      }
    };

    loadInitialMessages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id, organizationDetails?.id]);

  const handleInputChange = (val: string) => {
    setInput(val);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || !conversation) return;

    const userMessage: ConversationMessage = { role: "user", content: input };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");

    try {
      setIsLoading(true);
      await conversationService
        .createConversationMessage(conversation.id, updatedMessages)
        .then((response: ConversationMessage | undefined) => {
          if (response) {
            setMessages((prev) => [...prev, response]);
            if (response.outline) {
              console.log("Refinery content", response.outline);
              handleRefinery(response.outline);
            }
          } else {
            throw new Error("No response from the server");
          }
        })
        .catch((error: unknown) => {
          console.error("Chat error:", error);
          setMessages((prev) => [
            ...prev.slice(0, -1),
            {
              role: "assistant",
              content: "Sorry, an error occurred. Please try again.",
            },
          ]);
        })
        .finally(() => setIsLoading(false));
    } catch (error) {
      console.error("Chat error:", error);
      setIsLoading(false);
    }
  };

  const handleRefinery = async (outline: VideoOutline) => {
    const updatedClips = outline.clips.map((clip, index) => ({
      id: -(index + 1),
      asset_id: clip.fileId,
      start_time: clip.start_time,
      end_time: clip.end_time,
      position: index,
      overview: clip.overview,
    }));
    setClips(updatedClips);
  };

  return (
    <div className="flex flex-col h-full bg-neutral-900 border-r border-neutral-700 w-full">
      <div className="flex-1 space-y-4 p-4 pr-2 overflow-y-auto custom-scroll">
        {isInitialLoading ? (
          <DotLoader fullHeight />
        ) : (
          <>
            {messages.length === 0 && !isInitialLoading && !isLoading && (
              <div className="text-center text-white flex items-center justify-center flex-col h-full gap-4">
                <h2 className="text-2xl font-bold">Let&apos;s get started!</h2>
                <p className="w-1/2 text-center">
                  Please share your video outline, or just explain what you want
                  to create if you don&apos;t have an outline scripted. The more
                  detail you share the better!
                </p>
              </div>
            )}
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
                    "max-w-[80%] overflow-clip rounded-2xl px-4 py-2",
                    message.role === "user"
                      ? "bg-neutral-300 text-neutral-800 rounded-tr-none"
                      : "bg-[#242424] text-white rounded-tl-none",
                  )}
                >
                  <div className="prose prose-invert break-words">
                    {message.content && (
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {message.content}
                      </ReactMarkdown>
                    )}

                    {message.outline && (
                      <div className="pt-4">
                        <Outline outline={message.outline} />
                        {index === messages.length - 1 && (
                          <div className="flex my-4">
                            <Button
                              size="sm"
                              className="text-black bg-white hover:bg-neutral-300 px-6 font-bold rounded-full flex items-center"
                              onClick={() => nextStep?.()}
                            >
                              <FilmIcon />
                              Make Detailed Edits
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex w-full justify-start my-2">
                <DotLoader dotClassName="h-2 w-2" />
              </div>
            )}
          </>
        )}
      </div>

      <div className="border-t border-[#393939] p-4">
        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <textarea
            value={input}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="Type your message..."
            className="w-full bg-[#242424] border border-[#393939] text-white placeholder:text-gray-400 rounded-md p-2 resize-y min-h-[80px]"
            rows={3}
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={isLoading || !conversation}
              className="bg-white text-black hover:bg-gray-200"
            >
              Send
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
