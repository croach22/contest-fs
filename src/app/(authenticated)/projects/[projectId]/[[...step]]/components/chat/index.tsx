"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DotLoader } from "@/components/loader/dotLoader";
import React, { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import conversationService, {
  Conversation,
  ConversationMessage,
  VideoOutline,
  VideoOutlineClip,
} from "@/services/conversation.service";
import { Project, ProjectClip } from "@/types/project";
import OutlinePlayer from "./outline-player";
import projectsService from "@/services/projects.service";
import { Album } from "@/types/album";
import { Asset } from "@/types/asset";
import { useAuthContext } from "@/context/auth.context";
import EditableOutline from "./editable-outline";

interface ChatPageProps {
  nextStep?: () => void;
  project: Project;
  setProject: (project: Project) => void;
  folder: Album;
}

export const ChatPage: React.FC<ChatPageProps> = ({
  project,
  setProject,
  folder,
  nextStep,
}) => {
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [conversation, setConversation] = useState<Conversation | undefined>();
  const [previewClips, setPreviewClips] = useState<ProjectClip[]>([]);
  const [isUpdating, setIsUpdating] = useState(false);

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

  const handlePreview = (outline: VideoOutline) => {
    setPreviewClips(
      outline.clips.map((clip, index) => ({
        id: -(index + 1),
        asset_id: clip.fileId,
        start_time: clip.start_time,
        end_time: clip.end_time,
        position: index,
        overview: clip.overview,
      })),
    );
  };

  const updateMessage = async (index: number, editedOutline: VideoOutline) => {
    if (isUpdating || !conversation) return;
    setIsUpdating(true);

    try {
      // get previous message
      const editedOutlineClips = editedOutline.clips.map((clip) => ({
        overview: clip.overview,
      })) as unknown as VideoOutlineClip[];

      const updatedMessages = messages.map((msg, idx) =>
        idx === index && msg.role === "assistant"
          ? { ...msg, outline: { ...editedOutline, clips: editedOutlineClips } }
          : msg,
      );

      const updatedConversation =
        await conversationService.updateConversationMessage(
          conversation.id,
          updatedMessages,
        );
      if (!updatedConversation?.outline) {
        throw new Error("No response from the server");
      }

      setMessages((prevMessages) =>
        prevMessages.map((msg, idx) =>
          idx === index && msg.role === "assistant"
            ? { ...msg, outline: updatedConversation?.outline }
            : msg,
        ),
      );
    } catch (error) {
      console.error("Error updating message outline", error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleRefinery = (outline: VideoOutline) => {
    const clips = outline.clips.map((clip, index) => ({
      id: -(index + 1),
      asset_id: clip.fileId,
      start_time: clip.start_time,
      end_time: clip.end_time,
      position: index,
      overview: clip.overview,
    }));
    projectsService
      .replaceProject(project.id, {
        ...project,
        project_clips: clips,
        project_assets: project.project_assets || [],
      })
      .then((updatedProject) => {
        if (!updatedProject) {
          console.error("Error updating project clips");
          return;
        }
        setProject(updatedProject);
        if (nextStep) {
          nextStep();
        }
      });
  };

  const assets = useMemo(() => {
    const folderAssets = folder.photos ?? [];
    const projectAssets =
      project.project_assets
        ?.map((asset) => asset.photos)
        .filter((v): v is Asset => v !== undefined) ?? [];
    return [...folderAssets, ...projectAssets];
  }, [project.project_assets, folder.photos]);

  return (
    <div className="grid grid-cols-6 h-full">
      <div className="flex flex-col h-full max-h-[calc(100vh-3.5rem)] bg-neutral-900 border-r border-neutral-700 col-span-4">
        <div className="flex-1 space-y-4 p-4 md:p-8 max-h-[calc(100vh-10rem)] overflow-y-auto">
          {isInitialLoading ? (
            <DotLoader fullHeight />
          ) : (
            <div className="space-y-4 relative h-full">
              {messages.length === 0 && !isInitialLoading && !isLoading && (
                <div className="text-center text-white flex items-center justify-center flex-col h-full gap-4">
                  <h2 className="text-2xl font-bold">
                    Let&apos;s get started!
                  </h2>
                  <p className="w-1/2 text-center">
                    Please share your video outline, or just explain what you
                    want to create if you don&apos;t have an outline scripted.
                    The more detail you share the better!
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
                        <div className="mt-4 border-t border-gray-600 pt-4">
                          <EditableOutline
                            editable={
                              index === messages.length - 1 && !isUpdating
                            }
                            outline={message.outline}
                            onUpdate={(updatedOutline) =>
                              updateMessage(index, updatedOutline)
                            }
                          />
                          {index === messages.length - 1 && (
                            <>
                              {!isUpdating ? (
                                <div className="flex gap-4 justify-center items-center my-4">
                                  <Button
                                    variant={"outline"}
                                    className="text-white font-bold rounded-full"
                                    onClick={() =>
                                      handlePreview(message.outline!)
                                    }
                                  >
                                    Preview Outline
                                  </Button>
                                  <Button
                                    variant={"outline"}
                                    className="text-white font-bold rounded-full"
                                    onClick={() =>
                                      handleRefinery(message.outline!)
                                    }
                                  >
                                    Edit Timeline
                                  </Button>
                                </div>
                              ) : (
                                <div className="flex w-full justify-center my-4">
                                  <DotLoader dotClassName="h-2 w-2" />
                                  <p className="text-white ml-2">
                                    One moment while we reprocess your
                                    outline...
                                  </p>
                                </div>
                              )}
                            </>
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
            </div>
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
      <div className="bg-neutral-900 col-span-2 flex w-full h-full">
        <OutlinePlayer clips={previewClips} assets={assets} />
      </div>
    </div>
  );
};
