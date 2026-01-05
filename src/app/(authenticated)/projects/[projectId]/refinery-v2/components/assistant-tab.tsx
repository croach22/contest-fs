"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import { ArrowUp, FileText, FilmIcon } from "lucide-react";
import { PlayerRef } from "@remotion/player";

import { DotLoader } from "@/components/loader/dotLoader";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuthContext } from "@/context/auth.context";
import { cn } from "@/lib/utils";
import conversationService, {
  Conversation,
  ConversationMessage,
} from "@/services/conversation.service";
import briefService from "@/services/brief.service";
import type { Project } from "@/types/project";
import type { Brief } from "@/types/brief";
import Outline from "./outline";
import { UndoableState } from "@/components/nle-editor/editor/state/types";
import {
  useFullState,
  useWriteContext,
} from "@/components/nle-editor/editor/utils/use-context";
import { hydrateRemotionStateWithRemoteUrls } from "@/app/(authenticated)/projects/[projectId]/refinery-v2/hydrate-remotion";
import { usePostHogTracking } from "@/context/posthog.context";
import { BriefFormModal } from "@/app/(authenticated)/projects/[projectId]/components/media-page/components/brief-form-modal";
import projectsService from "@/services/projects.service";

const buildStateSignature = (state: UndoableState): string => {
  return JSON.stringify({
    tracks: state.tracks.map((track) => ({
      id: track.id,
      items: track.items,
    })),
    itemsCount: Object.keys(state.items).length,
    assetsCount: Object.keys(state.assets).length,
  });
};

export type AssistantTabProps = {
  project: Project;
  setProject: (project: Project) => void;
  playerRef: React.RefObject<PlayerRef | null>;
  onGoToEditor: () => void;
  isRefreshing: boolean;
  setIsRefreshing: (value: boolean) => void;
  input?: string;
  onInputChange?: (value: string) => void;
};

const AssistantTab: React.FC<AssistantTabProps> = ({
  project,
  setProject,
  playerRef,
  onGoToEditor,
  isRefreshing,
  setIsRefreshing,
  input: externalInput,
  onInputChange,
}) => {
  const { organizationDetails } = useAuthContext();
  const { trackPromptSent } = usePostHogTracking();
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [internalInput, setInternalInput] = useState("");
  const [conversation, setConversation] = useState<Conversation | undefined>();
  const [brief, setBrief] = useState<Brief | null>(null);
  const [briefLoaded, setBriefLoaded] = useState(false);
  const [showBriefForm, setShowBriefForm] = useState(false);
  const [pendingMessage, setPendingMessage] = useState<{
    content: string;
    clearInput: boolean;
  } | null>(null);

  // Use external input if provided, otherwise use internal state
  const input = externalInput !== undefined ? externalInput : internalInput;
  const setInput = onInputChange || setInternalInput;
  const [isAssistantWarningOpen, setIsAssistantWarningOpen] = useState(false);
  const [isAssistantWarningConfirmed, setIsAssistantWarningConfirmed] =
    useState(false);

  const outlineQueueRef = useRef(Promise.resolve());
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const shouldAutoScrollRef = useRef(true);

  const timelineWriteContext = useWriteContext();
  const fullState = useFullState();

  const currentTimelineSignature = useMemo(() => {
    return buildStateSignature(fullState.undoableState);
  }, [fullState.undoableState]);

  const isOutlineGenerated = useMemo(() => {
    if (messages.length === 0) return false;
    const lastMessage = messages[messages.length - 1];

    // Check if we have remotion_metadata
    if (lastMessage.remotion_metadata) {
      const messageSignature = buildStateSignature(
        lastMessage.remotion_metadata,
      );
      return messageSignature !== currentTimelineSignature;
    }

    // Fallback to old outline format (for backward compatibility)
    const outline = conversationService.parseVideoOutline(lastMessage);
    return Boolean(outline);
  }, [messages, currentTimelineSignature]);

  const scrollToBottom = useCallback(() => {
    if (messagesContainerRef.current && shouldAutoScrollRef.current) {
      messagesContainerRef.current.scrollTop =
        messagesContainerRef.current.scrollHeight;
    }
  }, []);

  const applyRemotionMetadataToTimeline = useCallback(
    async (remotionMetadata: UndoableState) => {
      if (!playerRef.current) {
        throw new Error("Player reference is not ready");
      }

      // Refresh project to ensure project_assets includes newly uploaded assets
      let refreshedProject = project;
      try {
        const updatedProject = await projectsService.getProjectById(project.id);
        if (updatedProject) {
          refreshedProject = updatedProject;
          setProject(updatedProject);
        }
      } catch (error) {
        console.warn("Failed to refresh project before hydration:", error);
        // Continue with existing project if refresh fails
      }

      // Hydrate the remotion metadata with remote URLs (including trickplayUrl)
      const hydrationResult = hydrateRemotionStateWithRemoteUrls(
        refreshedProject,
        remotionMetadata,
      );
      const hydratedState = hydrationResult.state;

      // Build asset status map - mark all assets as uploaded
      const assetStatus: Record<string, { type: "uploaded" }> = {};
      for (const assetId of Object.keys(hydratedState.assets)) {
        assetStatus[assetId] = { type: "uploaded" };
      }

      // Apply the hydrated state from backend in ONE atomic update
      timelineWriteContext.setState({
        update: (prev) => {
          return {
            ...prev,
            undoableState: hydratedState,
            assetStatus: assetStatus,
            selectedItems: [],
          };
        },
        commitToUndoStack: true,
      });

      try {
        playerRef.current.seekTo(0);
      } catch {
        // ignore seek errors on reset
      }
    },
    [playerRef, timelineWriteContext, project, setProject],
  );

  const handleRefinery = useCallback(
    (message: ConversationMessage) => {
      outlineQueueRef.current = outlineQueueRef.current
        .catch(() => undefined)
        .then(() => {
          // Check for remotion_metadata directly on message
          if (message.remotion_metadata) {
            applyRemotionMetadataToTimeline(message.remotion_metadata);
            return;
          }

          // Fallback: Legacy outline format (will be deprecated)
          const outline = conversationService.parseVideoOutline(message);
          if (outline) {
            // For now, just log. Backend will start sending remotion_metadata soon.
          }
        });

      return outlineQueueRef.current;
    },
    [applyRemotionMetadataToTimeline],
  );

  useEffect(() => {
    if (!organizationDetails?.id) return;

    const loadInitialMessages = async () => {
      try {
        const conversations = await conversationService.getConversations(
          project.id,
        );

        let selectedConversation: Conversation | undefined;

        if (!conversations || conversations.length === 0) {
          setIsRefreshing(true);
          try {
            const conversationResponse =
              await conversationService.createConversation({
                projectId: project.id,
                name: "Chat",
              });

            const createdConversation = conversationResponse.data;
            if (conversationResponse.status === 201 && createdConversation) {
              selectedConversation = createdConversation;
              await conversationService.streamWelcomeMessage(
                createdConversation.id,
                {
                  onMessage: async (message) => {
                    shouldAutoScrollRef.current = false;
                    setMessages((prev) => [...prev, message]);

                    // Check if message has remotion_metadata or is a video_outline
                    const hasRemotionMetadata = !!message.remotion_metadata;
                    const hasVideoOutline =
                      message.message_type === "video_outline";

                    if (hasRemotionMetadata || hasVideoOutline) {
                      await handleRefinery(message);
                      setIsRefreshing(false);
                    }
                  },
                  onError: (error) => {
                    console.error("Error streaming welcome message:", error);
                    setIsRefreshing(false);
                  },
                  onComplete: async () => {
                    // No-op: refreshing state is cleared in onMessage or onError
                  },
                },
              );
            }
          } catch (error) {
            console.error("Error creating conversation or streaming:", error);
            setIsRefreshing(false);
          }
        } else {
          selectedConversation = conversations[0];
          const existingMessages =
            await conversationService.getConversationMessages(
              selectedConversation.id,
            );
          if (existingMessages) {
            shouldAutoScrollRef.current = true;
            setMessages(existingMessages);
          }
        }

        if (!selectedConversation) return;

        setConversation(selectedConversation);
      } catch (error) {
        console.error("Error loading assistant messages:", error);
        setIsRefreshing(false);
      }
    };

    void loadInitialMessages();
  }, [handleRefinery, organizationDetails?.id, project.id, setIsRefreshing]);

  useEffect(() => {
    let isActive = true;

    const fetchBrief = async () => {
      try {
        const fetchedBrief = await briefService.getBrief(project.id);
        if (isActive && fetchedBrief) {
          setBrief(fetchedBrief);
        }
      } catch (error) {
        console.warn("No existing brief found for project:", error);
      } finally {
        if (isActive) {
          setBriefLoaded(true);
        }
      }
    };

    void fetchBrief();

    return () => {
      isActive = false;
    };
  }, [project.id]);

  const sendMessage = useCallback(
    async (content: string, options?: { clearInput?: boolean }) => {
      if (!content.trim() || !conversation) return;

      const userMessage: ConversationMessage = {
        role: "user",
        content,
        message_type: "user_message",
      };

      trackPromptSent(project.id, conversation.id);

      const outbound = [...messages, userMessage];
      shouldAutoScrollRef.current = true;
      setMessages(outbound);

      if (options?.clearInput) {
        setInput("");
      }

      try {
        setIsRefreshing(true);
        const response = await conversationService.createConversationMessage(
          conversation.id,
          outbound,
        );

        if (!response) {
          throw new Error("Empty response from assistant");
        }

        shouldAutoScrollRef.current = false;
        setMessages((prev) => [...prev, response]);

        // Check if response has remotion_metadata or is a video_outline
        const hasRemotionMetadata = !!response.remotion_metadata;
        const hasVideoOutline = response.message_type === "video_outline";

        if (hasRemotionMetadata || hasVideoOutline) {
          await handleRefinery(response);
        }
      } catch (error) {
        console.error("Chat error:", error);
        setMessages((prev) => [
          ...prev.slice(0, -1),
          {
            role: "assistant",
            content: "Sorry, an error occurred. Please try again.",
            message_type: "error",
          },
        ]);
      } finally {
        setIsRefreshing(false);
      }
    },
    [
      conversation,
      handleRefinery,
      messages,
      project.id,
      setIsRefreshing,
      setInput,
      trackPromptSent,
    ],
  );

  const handleSend = useCallback(
    (content?: string, clearInput = true) => {
      const nextContent = content ?? input;
      if (!nextContent.trim() || !conversation || isRefreshing) return;

      if (isOutlineGenerated && !isAssistantWarningConfirmed) {
        setPendingMessage({ content: nextContent, clearInput });
        setIsAssistantWarningOpen(true);
        return;
      }

      void sendMessage(nextContent, { clearInput });
    },
    [
      conversation,
      input,
      isAssistantWarningConfirmed,
      isOutlineGenerated,
      isRefreshing,
      sendMessage,
    ],
  );

  const handleContinue = useCallback(() => {
    setIsAssistantWarningOpen(false);
    setIsAssistantWarningConfirmed(true);

    if (pendingMessage) {
      void sendMessage(pendingMessage.content, {
        clearInput: pendingMessage.clearInput,
      });
      setPendingMessage(null);
    }
  }, [pendingMessage, sendMessage]);

  const handleBriefSubmit = useCallback(
    async (briefData: Partial<Brief>) => {
      const userPrompt = (briefData.user_prompt || "").trim();
      try {
        const submittedBrief = await briefService.submitBrief({
          project_id: project.id,
          user_prompt: userPrompt,
        });
        if (submittedBrief) {
          setBrief(submittedBrief);
        }
        setShowBriefForm(false);

        if (userPrompt) {
          handleSend(userPrompt, false);
        }
      } catch (error) {
        console.error("Failed to submit brief:", error);
      }
    },
    [handleSend, project.id],
  );

  const handleAssistantWarningOpenChange = useCallback((open: boolean) => {
    setIsAssistantWarningOpen(open);
    if (!open) {
      setPendingMessage(null);
    }
  }, []);

  // Scroll to bottom when messages change and auto-scroll is enabled
  useEffect(() => {
    if (shouldAutoScrollRef.current && messages.length > 0) {
      // Use setTimeout to ensure DOM has updated
      setTimeout(() => {
        scrollToBottom();
      }, 0);
    }
  }, [messages, scrollToBottom]);

  return (
    <div className="flex flex-col h-full bg-neutral-900 border-r border-neutral-700 w-full">
      <div
        ref={messagesContainerRef}
        className="flex-1 space-y-4 p-4 pr-2 overflow-y-auto custom-scroll"
      >
        {messages.length === 0 ? (
          <DotLoader fullHeight />
        ) : (
          <>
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
                    "max-w-[80%] overflow-hidden rounded-2xl px-4 py-2 select-text",
                    message.role === "user" ? "bg-neutral-300" : "bg-[#242424]",
                  )}
                >
                  <div
                    className={cn(
                      "prose break-words select-text [&_*]:select-text",
                      message.role === "user"
                        ? "text-neutral-800"
                        : "prose-invert",
                    )}
                    style={{
                      userSelect: "text",
                      WebkitUserSelect: "text",
                      MozUserSelect: "text",
                      msUserSelect: "text",
                    }}
                  >
                    {message.content &&
                      message.message_type !== "video_outline" && (
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm, remarkBreaks]}
                          components={{
                            p: ({ children }) => (
                              <p style={{ userSelect: "text" }}>{children}</p>
                            ),
                            span: ({ children }) => (
                              <span style={{ userSelect: "text" }}>
                                {children}
                              </span>
                            ),
                            div: ({ children }) => (
                              <div style={{ userSelect: "text" }}>
                                {children}
                              </div>
                            ),
                          }}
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
                              onClick={onGoToEditor}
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
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      <div className="relative border-t border-neutral-700 bg-neutral-900/95 backdrop-blur-sm">
        <div className="p-4">
          <div className="relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (input.trim() && !isRefreshing && conversation) {
                    handleSend();
                  }
                }
              }}
              placeholder="Enter your outline or prompt here..."
              className="w-full bg-[#242424] border border-[#393939] text-white placeholder:text-gray-400 rounded-md p-2 pr-12 resize-y min-h-[80px] max-h-[200px]"
              rows={3}
              style={{ paddingBottom: "2.5rem" }}
            />
            <Button
              onClick={() => setShowBriefForm(true)}
              disabled={!briefLoaded || isRefreshing || !conversation}
              variant="ghost"
              size="sm"
              className="absolute bottom-4 left-2 rounded-full bg-[#2b2b2b] px-3 text-white hover:bg-[#3a3a3a]"
            >
              <FileText className="size-4" />
              Brief
            </Button>
            <Button
              onClick={() => handleSend()}
              disabled={isRefreshing || !conversation}
              className="bg-white text-black hover:bg-gray-200 absolute bottom-4 right-2 rounded-full size-8"
            >
              <ArrowUp className="size-5" />
            </Button>
          </div>
          <AssistantWarning
            open={isAssistantWarningOpen}
            setOpen={handleAssistantWarningOpenChange}
            handleContinue={handleContinue}
          />
        </div>
      </div>

      {showBriefForm && (
        <BriefFormModal
          projectId={project.id}
          existingBrief={brief}
          onSubmit={handleBriefSubmit}
          onClose={() => setShowBriefForm(false)}
        />
      )}
    </div>
  );
};

export default AssistantTab;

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
