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
  VideoOutline,
} from "@/services/conversation.service";
import type { Asset } from "@/types/asset";
import type { Project } from "@/types/project";
import Outline from "@/app/(authenticated)/projects/[projectId]/components/refinery/components/chat/outline";
import { addRemoteAsset } from "@/components/nle-editor/editor/assets/add-remote-asset";
import { TrackType } from "@/components/nle-editor/editor/state/types";
import { runWithAutoSaveBlocker } from "@/components/nle-editor/editor/state/auto-save-guard";
import {
  useCurrentStateAsRef,
  useDimensions,
  useFps,
  useFullState,
  useWriteContext,
} from "@/components/nle-editor/editor/utils/use-context";
import { VideoItem } from "@/components/nle-editor/editor/items/video/video-item-type";

const progressiveOrder: (keyof NonNullable<Asset["variants"]>)[] = [
  "p1080",
  "p720",
  "p480",
  "p360",
  "full",
  "p240",
];

const pickProgressiveUrl = (
  variants: Asset["variants"] | undefined,
): string | null => {
  if (!variants) return null;
  for (const key of progressiveOrder) {
    const candidate = variants?.[key] as unknown as
      | { video_url?: string }
      | undefined;
    if (
      candidate &&
      typeof candidate.video_url === "string" &&
      candidate.video_url
    ) {
      return candidate.video_url as string;
    }
  }

  const hlsFallback = variants?.hls?.full?.video_url;
  return typeof hlsFallback === "string" && hlsFallback ? hlsFallback : null;
};

const buildClipSignature = (
  clips: Array<{ assetId: number | string; start: number; end: number }>,
) =>
  JSON.stringify(
    clips.map((clip) => ({
      assetId: clip.assetId,
      start: Number(clip.start.toFixed(3)),
      end: Number(clip.end.toFixed(3)),
    })),
  );

export type AssistantTabProps = {
  project: Project;
  playerRef: React.RefObject<PlayerRef | null>;
  onGoToEditor: () => void;
  isRefreshing: boolean;
  setIsRefreshing: (value: boolean) => void;
};

const MIN_CLIP_DURATION_SECONDS = 1 / 30; // avoid zero-length clips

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
  const stateRef = useCurrentStateAsRef();
  const fullState = useFullState();
  const { fps } = useFps();
  const { compositionWidth, compositionHeight } = useDimensions();

  const assetMap = useMemo(() => {
    const entries = new Map<number, Asset>();
    for (const projectAsset of project.project_assets ?? []) {
      if (projectAsset.photos) {
        entries.set(projectAsset.photos.id, projectAsset.photos);
      }
    }
    return entries;
  }, [project.project_assets]);

  const currentTimelineSignature = useMemo(() => {
    const tracks = fullState.undoableState.tracks;
    const items = fullState.undoableState.items;
    const assets = fullState.undoableState.assets;

    const ordered: Array<{ assetId: string; start: number; end: number }> = [];

    for (const track of tracks) {
      const trackItems = track.items
        .map((itemId) => items[itemId])
        .filter(
          (item): item is VideoItem => Boolean(item) && item.type === "video",
        )
        .sort((a, b) => a.from - b.from);

      for (const item of trackItems) {
        const asset = assets[item.assetId];
        const start = item.videoStartFromInSeconds;
        const end = start + item.durationInFrames / fps;
        const assetId = asset?.id ?? item.assetId;
        ordered.push({ assetId, start, end });
      }
    }

    return buildClipSignature(ordered);
  }, [
    fullState.undoableState.tracks,
    fullState.undoableState.items,
    fullState.undoableState.assets,
    fps,
  ]);

  const isOutlineGenerated = useMemo(() => {
    if (messages.length === 0) return false;
    const lastMessage = messages[messages.length - 1];
    const outline = conversationService.parseVideoOutline(lastMessage);
    if (!outline) return false;

    const outlineSignature = buildClipSignature(
      outline.clips.map((clip) => ({
        assetId: clip.fileId,
        start: clip.start_time,
        end: clip.end_time,
      })),
    );

    return outlineSignature !== currentTimelineSignature;
  }, [messages, currentTimelineSignature]);

  const applyOutlineToTimeline = useCallback(
    async (outline: VideoOutline) => {
      await runWithAutoSaveBlocker(async () => {
        if (!playerRef.current) {
          throw new Error("Player reference is not ready");
        }

        // We make a tiny no-op change to ensure a new state reference for the undo stack
        timelineWriteContext.setState({
          update: (prev) => ({
            ...prev,
            selectedItems: [...prev.selectedItems],
          }),
          commitToUndoStack: true,
        });

        timelineWriteContext.setState({
          update: (prev) => ({
            ...prev,
            undoableState: {
              ...prev.undoableState,
              tracks: [],
              items: {},
              assets: {},
            },
            assetStatus: {},
            selectedItems: [],
          }),
          commitToUndoStack: false,
        });

        let workingTracks: TrackType[] = [];
        let cumulativeFrame = 0;

        for (const clip of outline.clips) {
          if (clip.end_time <= clip.start_time) {
            continue;
          }

          const asset = assetMap.get(clip.fileId);
          const clipVariants =
            asset?.variants ?? (clip.variants as Asset["variants"] | undefined);
          const remoteUrl = pickProgressiveUrl(clipVariants);

          if (!remoteUrl) {
            throw new Error(
              `Unable to resolve media URL for asset ${clip.fileId}`,
            );
          }

          const filename =
            clip.filename ||
            asset?.display_name ||
            asset?.filename ||
            `asset-${clip.fileId}`;

          try {
            playerRef.current.seekTo(cumulativeFrame);
          } catch {
            // ignore seek errors and proceed
          }

          const currentState = stateRef.current;
          if (currentState) {
            workingTracks = currentState.undoableState.tracks;
          }

          const { itemId } = await addRemoteAsset({
            remote: {
              url: remoteUrl,
              filename,
              databaseId: clip.fileId,
            },
            timelineWriteContext,
            playerRef,
            dropPosition: null,
            fps: currentState?.undoableState.fps ?? fps,
            compositionWidth,
            compositionHeight,
            tracks: workingTracks,
            insertionTrackIndex: 0,
            commitToUndoStack: false,
          });

          const postAddState = stateRef.current;
          if (postAddState) {
            workingTracks = postAddState.undoableState.tracks;
          }

          const durationSeconds = Math.max(
            clip.end_time - clip.start_time,
            MIN_CLIP_DURATION_SECONDS,
          );
          const durationInFrames = Math.max(
            1,
            Math.round(
              durationSeconds * (postAddState?.undoableState.fps ?? fps),
            ),
          );
          const startFrame = Math.max(0, Math.round(cumulativeFrame));
          cumulativeFrame += durationInFrames;

          timelineWriteContext.setState({
            update: (prev) => {
              const existing = prev.undoableState.items[itemId];
              if (!existing || existing.type !== "video") {
                return prev;
              }

              const updated: VideoItem = {
                ...existing,
                durationInFrames,
                from: startFrame,
                videoStartFromInSeconds: clip.start_time,
              };

              return {
                ...prev,
                undoableState: {
                  ...prev.undoableState,
                  items: {
                    ...prev.undoableState.items,
                    [itemId]: updated,
                  },
                },
              };
            },
            commitToUndoStack: false,
          });
        }

        timelineWriteContext.setState({
          update: (prev) => ({
            ...prev,
            selectedItems: [],
          }),
          commitToUndoStack: true,
        });

        try {
          playerRef.current.seekTo(0);
        } catch {
          // ignore seek errors on final reset
        }
      });
    },
    [
      assetMap,
      compositionHeight,
      compositionWidth,
      fps,
      playerRef,
      stateRef,
      timelineWriteContext,
    ],
  );

  const handleRefinery = useCallback(
    (outline: VideoOutline) => {
      outlineQueueRef.current = outlineQueueRef.current
        .catch(() => undefined)
        .then(() => applyOutlineToTimeline(outline));

      return outlineQueueRef.current;
    },
    [applyOutlineToTimeline],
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
          console.log("[loadInitialMessages] Setting isRefreshing to true");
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
              let outlineApplied = false;
              await conversationService.streamWelcomeMessage(
                createdConversation.id,
                {
                  onMessage: async (message) => {
                    console.log("[loadInitialMessages] Adding message to state");
                    setMessages((prev) => [...prev, message]);

                    const outline =
                      conversationService.parseVideoOutline(message);
                    // Only apply outline once when we receive a complete outline message
                    if (outline && !outlineApplied) {
                      outlineApplied = true;
                      await handleRefinery(outline);
                      console.log("[loadInitialMessages] Setting isRefreshing to false");
                      setIsRefreshing(false);
                    }
                  },
                  onError: (error) => {
                    console.error("Error streaming welcome message:", error);
                    console.log("[loadInitialMessages] Setting isRefreshing to false (error)");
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
            console.log("[loadInitialMessages] Setting isRefreshing to false (catch)");
            setIsRefreshing(false);
          }
        } else {
          selectedConversation = conversations[0];
          const existingMessages =
            await conversationService.getConversationMessages(
              selectedConversation.id,
            );
          if (existingMessages) {
            console.log("[loadInitialMessages] Setting existing messages to state");
            setMessages(existingMessages);
          }
        }

        if (!selectedConversation) return;

        console.log("[loadInitialMessages] Setting conversation to state");
        setConversation(selectedConversation);
      } catch (error) {
        console.error("Error loading assistant messages:", error);
        console.log("[loadInitialMessages] Setting isRefreshing to false (outer catch)");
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
      const outline = conversationService.parseVideoOutline(response);
      if (outline) {
        await handleRefinery(outline);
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
