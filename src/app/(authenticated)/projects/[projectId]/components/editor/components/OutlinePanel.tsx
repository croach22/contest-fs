import React, { FC, useState } from 'react';

/** Example chat message type */
export interface ChatMessage {
  id: string;
  text: string;
  timestamp: number;
}

/** Example outline section type */
export interface OutlineSection {
  id: string;
  start: number;
  end: number;
  title: string;
  description: string;
}

interface OutlinePanelProps {
  /** The array of chat messages from the parent */
  messages: ChatMessage[];
  /** The array of outline sections from the parent */
  sections: OutlineSection[];
  /**
   * Called whenever the user sends a new message.
   * The parent can then update state (add to messages, generate new sections, etc).
   */
  onNewOutline: (inputText: string) => void;
}

/**
 * OutlinePanel component:
 * - Shows existing chat messages and outline sections (passed from parent).
 * - Has an input field for the user to type.
 * - On "Send," calls onNewOutline(inputText).
 */
const OutlinePanel: FC<OutlinePanelProps> = ({
  messages,
  sections,
  onNewOutline,
}) => {
  // Local state only for the current input field
  const [inputText, setInputText] = useState('');

  const handleSend = () => {
    const trimmed = inputText.trim();
    // Let the parent handle storing messages, generating new sections, etc.
    onNewOutline(trimmed);

    // Clear local input
    setInputText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="p-4 h-full flex flex-col">
      <div className='flex justify-between items-center pb-3'>
        <h3 className="text-lg font-semibold">Your Outline</h3>
        <button className="bg-white text-black px-3 rounded" onClick={handleSend}>Clear</button>
      </div>

      {/* Chat / messages area */}
      { sections.length === 0 && (
        <>
        {/* <div className="flex-1 overflow-y-auto border border-gray-300 rounded p-2 mb-2">
          {messages.map((msg) => (
            <div key={msg.id} className="mb-2">
              <div className="text-xs text-gray-500">
                {new Date(msg.timestamp).toLocaleTimeString()}
              </div>
              <div className="text-sm bg-gray-100 p-2 rounded">
                {msg.text}
              </div>
            </div>
          ))}
        </div> */}

        {/* Input row */}
        <div className="flex items-center mb-4">
          <input
            className="flex-1 border border-gray-300 bg-transparent rounded p-2 mr-2"
            placeholder="Type your outline idea or question..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button
            onClick={handleSend}
            className="bg-white text-black px-3 py-2 rounded"
          >
            Send
          </button>
        </div>
        </>
      )}

      {/* Outline sections (mocked blocks) */}
      <div className="overflow-y-auto border-t border-gray-300 pt-2">
        {sections.map((sec) => (
          <div key={sec.id} className="mb-4">
            <strong className="block">{sec.title}</strong>
            <p className="text-sm text-gray-700">{sec.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default OutlinePanel;
