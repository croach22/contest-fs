"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Icon } from "@iconify/react/dist/iconify.js";
import VideoLibrary from "./video-library";
import type { Project, ProjectClip } from "@/types/project";
import type { Album } from "@/types/album";
import AlternateTakes from "./alternate-takes";

interface ActionPanelProps {
  project: Project;
  setProject: (project: Project) => void;
  folder: Album;
  setFolder: (folder: Album) => void;
  selectedClip: ProjectClip | null;
  onAddClipToTimeline: (clipData: any) => void;
}

export default function ActionPanel({
  project,
  setProject,
  folder,
  setFolder,
  selectedClip,
  onAddClipToTimeline
}: Readonly<ActionPanelProps>) {
  const [activeTab, setActiveTab] = useState("alternatives");

  return (
    <div className="h-full flex flex-col bg-neutral-900 border-l border-neutral-700">
      <Tabs 
        defaultValue="alternatives" 
        className="h-full flex flex-col"
        value={activeTab}
        onValueChange={setActiveTab}
      >
        <div className="border-b border-neutral-700">
          <TabsList className="bg-transparent h-12 w-full justify-start px-2 gap-1">
            <TabsTrigger 
              value="alternatives" 
              className="data-[state=active]:bg-neutral-800 data-[state=active]:text-white text-neutral-400 hover:text-white"
            >
              <Icon icon="heroicons:sparkles" className="mr-2 h-4 w-4" />
              Alternatives
            </TabsTrigger>
            <TabsTrigger 
              value="assets" 
              className="data-[state=active]:bg-neutral-800 data-[state=active]:text-white text-neutral-400 hover:text-white"
            >
              <Icon icon="heroicons:photo" className="mr-2 h-4 w-4" />
              Assets
            </TabsTrigger>
            <TabsTrigger 
              value="ai" 
              className="data-[state=active]:bg-neutral-800 data-[state=active]:text-white text-neutral-400 hover:text-white"
            >
              <Icon icon="heroicons:cpu-chip" className="mr-2 h-4 w-4" />
              AI Tools
            </TabsTrigger>
          </TabsList>
        </div>
        
        <TabsContent value="alternatives" className="flex-grow overflow-hidden m-0 p-0">
          <AlternateTakes 
            project={project} 
            chapter={selectedClip}
            onAddToTimeline={onAddClipToTimeline}
          />
        </TabsContent>
        
        <TabsContent value="assets" className="flex-grow overflow-auto m-0 p-4">
          <div className="text-neutral-400 text-center py-8">
            <Icon icon="heroicons:photo" className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-medium text-white mb-2">Project Assets</h3>
            <p>Browse and manage your project assets here.</p>
          </div>
        </TabsContent>
        
        <TabsContent value="ai" className="flex-grow overflow-auto m-0 p-4">
          <div className="text-neutral-400 text-center py-8">
            <Icon icon="heroicons:cpu-chip" className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-medium text-white mb-2">AI Tools</h3>
            <p>Generate content and enhance your project with AI tools.</p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
} 