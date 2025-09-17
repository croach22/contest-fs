"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DotLoader } from "@/components/loader/dotLoader";
import React, { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import conversationService, {
  Conversation,
  ConversationMessage,
  VideoOutline,
} from "@/services/conversation.service";
import { Project, ProjectClip } from "@/types/project";
import { useAuthContext } from "@/context/auth.context";
import Outline from "./outline";
import { ArrowUp, FilmIcon } from "lucide-react";
import {
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { getVideoClips } from "@/lib/project";

interface ChatPageProps {
  nextStep?: () => void;
  project: Project;
  setClips: (clips: ProjectClip[]) => void;
  isRefreshing: boolean;
  setIsRefreshing: (isRefreshing: boolean) => void;
}

export const ChatPage: React.FC<ChatPageProps> = ({
  project,
  setClips,
  nextStep,
  isRefreshing,
  setIsRefreshing,
}) => {
  const [isAssistantWarningOpen, setIsAssistantWarningOpen] = useState(false);
  const [isAssistantWarningConfirmed, setIsAssistantWarningConfirmed] =
    useState(false);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [input, setInput] = useState("");
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [conversation, setConversation] = useState<Conversation | undefined>();

  const { organizationDetails } = useAuthContext();

  const isOutlineGenerated = useMemo(() => {
    // check if the last message outline is equal to project.project_clips
    if (messages.length === 0) return false;
    const lastMessage = messages[messages.length - 1];
    const outline = conversationService.parseVideoOutline(lastMessage);
    if (lastMessage.role !== "assistant" || outline == null) return false;
    const clips = outline.clips.map((clip) => ({
      start_time: clip.start_time,
      end_time: clip.end_time,
      overview: clip.overview,
    }));
    const projectClips = getVideoClips(project).map((clip) => ({
      start_time: clip.start_time,
      end_time: clip.end_time,
      overview: clip.overview,
    }));
    return JSON.stringify(clips) !== JSON.stringify(projectClips);
  }, [messages, project]);

  const handleSend = () => {
    if (isOutlineGenerated && !isAssistantWarningConfirmed) {
      setIsAssistantWarningOpen(true);
    } else {
      handleSubmit();
    }
  };

  const handleContinue = () => {
    setIsAssistantWarningOpen(false);
    setIsAssistantWarningConfirmed(true);
    handleSubmit();
  };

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
          setIsRefreshing(true);
          selectedConversation = await conversationService
            .createConversation({
              projectId: project.id,
              name: "Chat",
            })
            .then((conversationResponse) => {
              const conversation = conversationResponse.data;
              // if the conversation was created successfully, stream the welcome message
              if (conversationResponse.status === 201 && conversation) {
                conversationService.streamWelcomeMessage(conversation.id, {
                  onMessage: (message: ConversationMessage) => {
                    setMessages((prev) => [...prev, message]);
                    const outline =
                      conversationService.parseVideoOutline(message);
                    if (outline != null) {
                      handleRefinery(outline);
                    }
                  },
                  onError: (error: string) => {
                    console.error("Error streaming welcome message:", error);
                    setIsRefreshing(false);
                  },
                  onComplete: () => {
                    setIsRefreshing(false);
                  },
                });
              }
              return conversation;
            });
        } else {
          selectedConversation = conversations[0];
          const messages = await conversationService.getConversationMessages(
            conversations[0].id,
          );
          if (messages) {
            setMessages(messages);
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

  const handleSubmit = async () => {
    if (!input.trim() || !conversation) return;

    const userMessage: ConversationMessage = {
      role: "user",
      content: input,
      message_type: "user_message",
    };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");

    try {
      setIsRefreshing(true);
      await conversationService
        .createConversationMessage(conversation.id, updatedMessages)
        .then((response: ConversationMessage | undefined) => {
          if (response) {
            setMessages((prev) => [...prev, response]);
            const outline = conversationService.parseVideoOutline(response);
            if (outline != null) {
              handleRefinery(outline);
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
              message_type: "error",
            },
          ]);
        })
        .finally(() => setIsRefreshing(false));
    } catch (error) {
      console.error("Chat error:", error);
      setIsRefreshing(false);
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
      search_mode: clip.searchMode,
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
            {messages.length === 0 && !isInitialLoading && !isRefreshing && (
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
                    message.role === "user" ? "bg-neutral-300" : "bg-[#242424]",
                  )}
                >
                  <div
                    className={cn(
                      "prose break-words",
                      message.role === "user"
                        ? "text-neutral-800"
                        : "prose-invert",
                    )}
                  >
                    {message.content &&
                      message.message_type !== "video_outline" && (
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm, remarkBreaks]}
                        >
                          {message.content}
                        </ReactMarkdown>
                      )}

                    {message.message_type === "video_outline" && (
                      <div className="pt-4">
                        <Outline
                          outline={
                            conversationService.parseVideoOutline(message)!
                          }
                        />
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
            {isRefreshing && (
              <div className="flex items-baseline gap-0.5 max-w-[80%] overflow-clip rounded-2xl px-4 py-4 bg-[#242424] text-white rounded-tl-none animate-pulse text-sm">
                Thinking
                <DotLoader
                  dotClassName="size-0.5 bg-neutral-100"
                  className="gap-0.5"
                />
              </div>
            )}
          </>
        )}
      </div>

      <div className="p-4">
        <div className="flex flex-col gap-2 relative">
          <textarea
            value={input}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="Enter your outline or prompt here..."
            className="w-full bg-[#242424] border border-[#393939] text-white placeholder:text-gray-400 rounded-md p-2 resize-y min-h-[80px]"
            rows={3}
          />
          <Button
            onClick={handleSend}
            disabled={isRefreshing || !conversation}
            className="bg-white text-black hover:bg-gray-200 absolute bottom-2 right-4 rounded-full size-8"
          >
            <ArrowUp className="size-5" />
          </Button>
        </div>
        <AssistantWarning
          open={isAssistantWarningOpen}
          setOpen={setIsAssistantWarningOpen}
          handleContinue={handleContinue}
        />
      </div>
    </div>
  );
};

function AssistantWarning({
  open,
  setOpen,
  handleContinue,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  handleContinue: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogContent className="bg-neutral-900 max-w-3xl border-none rounded-lg">
        <AlertDialogHeader className="space-y-4">
          <AlertDialogTitle className="text-white text-2xl font-normal">
            Re-prompting your outline will overwrite manual edits.
          </AlertDialogTitle>
          <AlertDialogDescription className="text-white">
            I noticed you made some edits to your outline. Are you sure you want
            me to re-generate a new outline for you? This will overwrite your
            edits.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="sm:justify-center gap-2">
          <AlertDialogCancel
            onClick={() => setOpen(false)}
            className="rounded-full bg-neutral-100 text-black font-bold px-6 hover:bg-neutral-200"
          >
            Never mind, I’ll make manual edits
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleContinue}
            className="rounded-full bg-blue-500 text-white font-bold px-6 hover:bg-blue-600"
          >
            Continue
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
