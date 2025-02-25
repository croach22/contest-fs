"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DotLoader } from "@/components/loader/dotLoader";
import React, { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import conversationService, {
  Conversation,
  ConversationMessage,
  VideoOutline,
} from "@/services/conversation.service";
import { Project } from "@/types/project";

interface ChatPageProps {
  nextStep?: () => void;
  project: Project;
}

export const ChatPage: React.FC<ChatPageProps> = ({ project, nextStep }) => {
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [conversation, setConversation] = useState<Conversation | undefined>();

  useEffect(() => {
    const loadInitialMessages = async () => {
      try {
        // Fetch or create the initial conversation for the project
        const conversations = await conversationService.getConversations(project.id);
        let selectedConversation: Conversation | undefined;
        if (!conversations || conversations.length === 0) {
          selectedConversation = await conversationService.createConversation({
            projectId: project.id,
            name: "Chat",
          });
          console.log('Created conversation:', selectedConversation);
          
        } else {
          selectedConversation = conversations[0];
        }

        if (!selectedConversation) return;
        setConversation(selectedConversation);

        // Load any existing messages for the conversation
        const initialMessages = await conversationService.getConversationMessages(
          selectedConversation.id
        );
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
  }, [project.id]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || !conversation) return;

    // Add user message to local state
    const userMessage: ConversationMessage = { role: "user", content: input };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");

    try {
      // Add a placeholder for assistant's message in local state
      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);
      setIsLoading(true);

      // Stream the next response
      // await conversationService.streamConversation(conversation.id, updatedMessages, {
      //   onMessage: (content: string) => {
      //     // Append partial tokens to the last assistant message
      //     setMessages((prev) => {
      //       const newMessages = [...prev];
      //       const lastMessage = newMessages[newMessages.length - 1];

      //       if (lastMessage.role === "assistant") {
      //         // TODO: Fix this, the messages are being sent duplicated
      //         // messages are being sent duplicated, so we need to check if the last part of the message is already there
      //         if (lastMessage.content.endsWith(content)) {
      //           return newMessages;
      //         }
      //         console.log("Appending to last message:", content);
      //         lastMessage.content += content;
      //         // add \n to separate the messages
      //         lastMessage.content += "\n";
      //       }

      //       return newMessages;
      //     });
      //   },
      //   onError: (error: unknown) => {
      //     console.error("Chat error:", error);
      //     // Replace the placeholder with an error message
      //     setMessages((prev) => [
      //       ...prev.slice(0, -1),
      //       {
      //         role: "assistant",
      //         content: "Sorry, an error occurred. Please try again.",
      //       },
      //     ]);
      //     setIsLoading(false);
      //   },
      //   onComplete: () => {
      //     setIsLoading(false);
      //   },
      // });
      const response = await conversationService.createConversationMessage(conversation.id, updatedMessages)
      .then((response: VideoOutline | undefined) => {
        if (response) {
          setMessages((prev) => [...prev, { role: "assistant", content: response.overview, outline: response }]);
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
      console.log("Response:", response);
    } catch (error) {
      console.error("Chat error:", error);
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-neutral-900">
      <div className="flex-1 space-y-4 p-4 md:p-8 max-h-[calc(100vh-16rem)] overflow-y-auto">
        {isInitialLoading ? (
          <DotLoader fullHeight />
        ) : (
          <div className="space-y-4 relative h-full">
            {messages.length === 0 && !isInitialLoading && !isLoading && (
              <div className='text-center text-white flex items-center justify-center flex-col h-full gap-4'>
                <h2 className='text-2xl font-bold'>
                  Lets get started!
                </h2>
                <p className='w-1/2 text-center'>
                Please share your video outline, or just explain what you want to create if you don&apos;t have an outline scripted. The more detail you share the better!
                </p>
              </div>
            )}
            {messages.map((message, index) => (
              <div
                key={index}
                className={cn(
                  "flex w-full",
                  message.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[80%] overflow-clip rounded-2xl px-4 py-2",
                    message.role === "user"
                      ? "bg-blue-600 text-white rounded-tr-none"
                      : "bg-[#242424] text-white rounded-tl-none"
                  )}
                >
                  <div className="prose prose-invert break-words">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                    >
                      {message.content}
                    </ReactMarkdown>
                    
                    {message.outline && (
                      <div className="mt-4 border-t border-gray-600 pt-4">
                        <h3 className="text-xl font-bold mb-2">{message.outline.title}</h3>
                        <p className="text-gray-300 mb-4">{message.outline.overview}</p>
                        
                        <div className="space-y-4">
                          {message.outline.clips?.map((clip, index) => (
                            <div key={index} className="bg-black/30 p-4 rounded-lg">
                              <div className="flex items-center gap-2 text-sm text-gray-400 mb-2">
                                <span>File: {clip.fileId}</span>
                                <span>•</span>
                                <span>{clip.start_time}s - {clip.end_time}s</span>
                              </div>
                              <p className="text-white">{clip.description}</p>
                            </div>
                          ))}
                        </div>
                      </div>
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

      {/* Input form */}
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
            disabled={isLoading || !conversation}
            className="bg-white text-black hover:bg-gray-200"
          >
            Send
          </Button>
        </form>
      </div>

      {/* TODO: Remove after we have the context tooling */}
      <div className="flex justify-end p-4">
        <Button
          className="border bg-[#38D535] border-none text-white font-bold"
          onClick={() => nextStep && nextStep()}
          type="button"
        >
          Continue
        </Button>
      </div>
    </div>
  );
};
