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
import { ArrowUp, FilmIcon } from "lucide-react";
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
import type { Project } from "@/types/project";
import Outline from "@/app/(authenticated)/projects/[projectId]/components/refinery/components/chat/outline";
import { UndoableState } from "@/components/nle-editor/editor/state/types";
import {
  useFullState,
  useWriteContext,
} from "@/components/nle-editor/editor/utils/use-context";
import { hydrateRemotionStateWithRemoteUrls } from "@/app/(authenticated)/projects/[projectId]/refinery-v2/hydrate-remotion";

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
  playerRef: React.RefObject<PlayerRef | null>;
  onGoToEditor: () => void;
  isRefreshing: boolean;
  setIsRefreshing: (value: boolean) => void;
};

const AssistantTab: React.FC<AssistantTabProps> = ({
  project,
  playerRef,
  onGoToEditor,
  isRefreshing,
  setIsRefreshing,
}) => {
  const { organizationDetails } = useAuthContext();
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [input, setInput] = useState("");
  const [conversation, setConversation] = useState<Conversation | undefined>();
  const [isAssistantWarningOpen, setIsAssistantWarningOpen] = useState(false);
  const [isAssistantWarningConfirmed, setIsAssistantWarningConfirmed] =
    useState(false);

  const outlineQueueRef = useRef(Promise.resolve());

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

  const applyRemotionMetadataToTimeline = useCallback(
    (remotionMetadata: UndoableState) => {
      console.log("🔄 [applyRemotionMetadataToTimeline] STARTED");
      console.log("📊 [applyRemotionMetadataToTimeline] Incoming metadata:", {
        tracksCount: remotionMetadata.tracks.length,
        itemsCount: Object.keys(remotionMetadata.items).length,
        assetsCount: Object.keys(remotionMetadata.assets).length,
      });

      if (!playerRef.current) {
        console.error(
          "❌ [applyRemotionMetadataToTimeline] Player reference is not ready",
        );
        throw new Error("Player reference is not ready");
      }

      console.log(
        "✅ [applyRemotionMetadataToTimeline] Player reference is ready",
      );

      // Hydrate the remotion metadata with remote URLs (including trickplayUrl)
      console.log(
        "💧 [applyRemotionMetadataToTimeline] Hydrating state with remote URLs...",
      );
      const hydrationResult = hydrateRemotionStateWithRemoteUrls(
        project,
        remotionMetadata,
      );
      const hydratedState = hydrationResult.state;

      console.log("✅ [applyRemotionMetadataToTimeline] Hydration complete:", {
        assetsUpdated: hydrationResult.assetsUpdated,
        tracksCount: hydratedState.tracks.length,
        itemsCount: Object.keys(hydratedState.items).length,
        assetsCount: Object.keys(hydratedState.assets).length,
      });

      // Build asset status map - mark all assets as uploaded
      const assetStatus: Record<string, { type: "uploaded" }> = {};
      for (const assetId of Object.keys(hydratedState.assets)) {
        assetStatus[assetId] = { type: "uploaded" };
      }

      console.log(
        "📦 [applyRemotionMetadataToTimeline] Built assetStatus for",
        Object.keys(assetStatus).length,
        "assets",
      );

      // Get current state before update
      const prevState = fullState.undoableState;
      console.log(
        "📸 [applyRemotionMetadataToTimeline] Current state before update:",
        {
          tracksCount: prevState.tracks.length,
          itemsCount: Object.keys(prevState.items).length,
          assetsCount: Object.keys(prevState.assets).length,
        },
      );

      // Apply the hydrated state from backend in ONE atomic update
      console.log("🔧 [applyRemotionMetadataToTimeline] Calling setState...");
      timelineWriteContext.setState({
        update: (prev) => {
          console.log(
            "🔄 [applyRemotionMetadataToTimeline] Inside setState update function",
          );
          console.log("📋 [applyRemotionMetadataToTimeline] Previous state:", {
            tracksCount: prev.undoableState.tracks.length,
            itemsCount: Object.keys(prev.undoableState.items).length,
            assetsCount: Object.keys(prev.undoableState.assets).length,
          });

          const newState = {
            ...prev,
            undoableState: hydratedState,
            assetStatus: assetStatus,
            selectedItems: [],
          };

          console.log(
            "✨ [applyRemotionMetadataToTimeline] New state created:",
            {
              tracksCount: newState.undoableState.tracks.length,
              itemsCount: Object.keys(newState.undoableState.items).length,
              assetsCount: Object.keys(newState.undoableState.assets).length,
            },
          );

          return newState;
        },
        commitToUndoStack: true,
      });

      console.log(
        "✅ [applyRemotionMetadataToTimeline] setState call completed",
      );

      try {
        console.log("⏪ [applyRemotionMetadataToTimeline] Seeking player to 0");
        playerRef.current.seekTo(0);
        console.log("✅ [applyRemotionMetadataToTimeline] Seek completed");
      } catch (error) {
        console.warn(
          "⚠️ [applyRemotionMetadataToTimeline] Seek error (ignoring):",
          error,
        );
        // ignore seek errors on reset
      }

      console.log("🏁 [applyRemotionMetadataToTimeline] COMPLETED");
    },
    [playerRef, timelineWriteContext, fullState.undoableState, project],
  );

  const handleRefinery = useCallback(
    (message: ConversationMessage) => {
      console.log("🎯 [handleRefinery] STARTED", {
        messageType: message.message_type,
        hasRemotionMetadata: !!message.remotion_metadata,
        role: message.role,
      });

      outlineQueueRef.current = outlineQueueRef.current
        .catch(() => undefined)
        .then(() => {
          console.log("⚡ [handleRefinery] Queue executing for message");

          // Check for remotion_metadata directly on message
          if (message.remotion_metadata) {
            console.log(
              "✨ [handleRefinery] Found remotion_metadata, calling applyRemotionMetadataToTimeline",
            );
            applyRemotionMetadataToTimeline(message.remotion_metadata);
            console.log(
              "✅ [handleRefinery] applyRemotionMetadataToTimeline call completed",
            );
            return;
          }

          // Fallback: Legacy outline format (will be deprecated)
          const outline = conversationService.parseVideoOutline(message);
          if (outline) {
            console.log(
              "⚠️ [handleRefinery] Using legacy outline format (deprecated)",
            );
            // For now, just log. Backend will start sending remotion_metadata soon.
          } else {
            console.log(
              "ℹ️ [handleRefinery] No remotion_metadata or outline found",
            );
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
                    console.log("👋 [streamWelcomeMessage] Received message:", {
                      messageType: message.message_type,
                      hasRemotionMetadata: !!message.remotion_metadata,
                      role: message.role,
                    });
                    setMessages((prev) => [...prev, message]);

                    // Check if message has remotion_metadata or is a video_outline
                    const hasRemotionMetadata = !!message.remotion_metadata;
                    const hasVideoOutline =
                      message.message_type === "video_outline";

                    if (hasRemotionMetadata || hasVideoOutline) {
                      console.log(
                        "🚀 [streamWelcomeMessage] Calling handleRefinery...",
                      );
                      await handleRefinery(message);
                      console.log(
                        "✅ [streamWelcomeMessage] handleRefinery completed",
                      );
                      setIsRefreshing(false);
                    } else {
                      console.log(
                        "ℹ️ [streamWelcomeMessage] Message does not contain remotion_metadata or video_outline",
                      );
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

  const handleSend = () => {
    if (isOutlineGenerated && !isAssistantWarningConfirmed) {
      setIsAssistantWarningOpen(true);
    } else {
      void handleSubmit();
    }
  };

  const handleContinue = () => {
    setIsAssistantWarningOpen(false);
    setIsAssistantWarningConfirmed(true);
    void handleSubmit();
  };

  const handleSubmit = useCallback(async () => {
    if (!input.trim() || !conversation) return;

    const userMessage: ConversationMessage = {
      role: "user",
      content: input,
      message_type: "user_message",
    };

    const outbound = [...messages, userMessage];
    setMessages(outbound);
    setInput("");

    try {
      setIsRefreshing(true);
      const response = await conversationService.createConversationMessage(
        conversation.id,
        outbound,
      );

      if (!response) {
        throw new Error("Empty response from assistant");
      }

      setMessages((prev) => [...prev, response]);

      console.log("📨 [handleSubmit] Received response:", {
        messageType: response.message_type,
        hasRemotionMetadata: !!response.remotion_metadata,
        role: response.role,
      });

      // Check if response has remotion_metadata or is a video_outline
      const hasRemotionMetadata = !!response.remotion_metadata;
      const hasVideoOutline = response.message_type === "video_outline";

      if (hasRemotionMetadata || hasVideoOutline) {
        console.log("🚀 [handleSubmit] Calling handleRefinery...");
        await handleRefinery(response);
        console.log("✅ [handleSubmit] handleRefinery completed");
      } else {
        console.log(
          "ℹ️ [handleSubmit] Response does not contain remotion_metadata or video_outline",
        );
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
  }, [conversation, handleRefinery, input, messages, setIsRefreshing]);

  return (
    <div className="flex flex-col h-full bg-neutral-900 border-r border-neutral-700 w-full">
      <div className="flex-1 space-y-4 p-4 pr-2 overflow-y-auto custom-scroll">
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
          </>
        )}
      </div>

      <div className="p-4">
        <div className="flex flex-col gap-2 relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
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
