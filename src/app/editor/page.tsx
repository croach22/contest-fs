'use client';
import React, { useState } from 'react';
import { NextPage } from 'next';
import OutlinePanel, { ChatMessage, OutlineSection } from './components/OutlinePanel';
import Timeline from './components/Timeline';
import VideoLibrary from './components/VideoLibrary';
import { Clip } from './types/clip';
import PreviewPlayer from './components/PreviewPlayer';
import { INITIAL_CLIPS, MOCK_VIDEOS } from './test-data';

const EditorPage: NextPage = () => {
  // Outline messages
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sections, setSections] = useState<OutlineSection[]>([]);

  // Suggested partial clips
  const [suggestedClips, setSuggestedClips] = useState<Clip[]>([]);

  // Timeline clips
  const [clips, setClips] = useState<Clip[]>([]);

  // Handle new outline message from OutlinePanel
 // Each time the user sends text, we add a new message & mock new outline sections
 const handleNewOutline = (inputText: string) => {

  if (!inputText.trim()) {
    setSections([]);
    setSuggestedClips([]);
    return;
  }

  const now = Date.now();
  // 1) Add a new chat message
  const newMsg: ChatMessage = {
    id: `msg-${now}`,
    text: inputText,
    timestamp: now,
  };
  setMessages((prev) => [...prev, newMsg]);

  // 2) Mock new outline blocks (as in your old snippet)
  const newSections: OutlineSection[] = [
    {
      id: `hook-${now}`,
      start: 0,
      end: 10,
      title: 'Hook (00:00–00:10)',
      description: 'Start with a bold statement, intriguing question, or attention-grabbing soundbite...',
    },
    {
      id: `pitch-${now}`,
      start: 10,
      end: 30,
      title: 'Podcast Pitch (0:10–0:30)',
      description: 'Briefly introduce your episode and guest...',
    },
    {
      id: `highlight-${now}`,
      start: 30,
      end: 50,
      title: 'Highlight Reel (0:30–0:50)',
      description: 'Flash a couple of engaging clips...',
    },
    {
      id: `cta-${now}`,
      start: 50,
      end: 60,
      title: 'Call-to-Action (0:50–1:00)',
      description: 'Close with an invitation...',
    },
  ];
  setSections(newSections);
  setSuggestedClips(INITIAL_CLIPS);
  setClips(INITIAL_CLIPS);
};

  return (
    <div className="grid grid-cols-3 h-screen text-white bg-black p-2">
      {/* Left panel: video library */}
      <div className="border-r border-gray-300 overflow-y-auto">
        <VideoLibrary
          videos={MOCK_VIDEOS}
          suggestedClips={suggestedClips}
        />
      </div>

      {/* Right area: top half = preview, bottom half = timeline */}
      <div className="col-span-2 p-4">
        <div className="grid grid-rows-2 w-full">
          <div className='grid grid-cols-2 gap-4'>
            <PreviewPlayer clips={clips} assets={MOCK_VIDEOS} />
            <OutlinePanel messages={messages} sections={sections} onNewOutline={handleNewOutline} />
          </div>

          <Timeline
            clips={clips}
            setClips={setClips}
            assets={MOCK_VIDEOS}
          />
        </div>
      </div>
  </div>
  );
};

export default EditorPage;
