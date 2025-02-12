"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import chatService from "@/services/chat.service";
import { useEffect, useState } from "react";
import { ChatMessage } from "@/services/chat.service";
import { AIMessageChunk } from "@langchain/core/messages";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
  import { TypeAnimation } from 'react-type-animation';


interface StreamResponse {
  agent: {
    messages: [AIMessageChunk]
  }
}

export default function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // useEffect(() => {
  //   const loadChatHistory = async () => {
  //     const response = await chatService.getChatHistory();
  //     if (response.data) {
  //       setMessages(response.data);
  //     }
  //   };

  //   if (authToken) {
  //     loadChatHistory(); //   }
  // }, [authToken]);

  function TypingEffect({ text }: { text: string }) {
    const [displayedText, setDisplayedText] = useState('');
  
    useEffect(() => {
      let currentIndex = 0;
      const interval = setInterval(() => {
        currentIndex++;
        setDisplayedText(text.slice(0, currentIndex));
        if (currentIndex >= text.length) {
          clearInterval(interval);
        }
      }, 50); // adjust speed (ms per character)
  
      return () => {
        clearInterval(interval);
      };
    }, [text]);
  
    return <div>{displayedText}</div>;
  }

  function TypingMarkdown({ text }: { text: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]}>
      {text}
    </ReactMarkdown>
  );
}

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    // Add user message
    const userMessage: ChatMessage = { role: 'user', content: input };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput('');
    setIsLoading(true);

    try {
      // Create a placeholder for assistant's message
      setMessages(prev => [...prev, { role: 'assistant', content: '' }]);

      await chatService.streamChat(
        updatedMessages,
        {
          onMessage: (content: string) => {
            try {
              const parsed = JSON.parse(content) as StreamResponse;
              const message = parsed.agent.messages[0].kwargs.content;
              setMessages(prev => {
                const newMessages = [...prev];
                const lastMessage = newMessages[newMessages.length - 1];
                lastMessage.content += message;
                return newMessages;
              });
            } catch (e) {
              console.error('Error parsing LangChain message:', e);
            }
          },
          onError: (error) => {
            console.error('Chat error:', error);
            setMessages(prev => [
              ...prev.slice(0, -1),
              { role: 'assistant', content: 'Sorry, an error occurred. Please try again.' }
            ]);
            setIsLoading(false);
          },
          onComplete: () => {
            setIsLoading(false);
          }
        }
      );
    } catch (error) {
      console.error('Chat error:', error);
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-black">
      <div className="flex-1 space-y-4 p-4 md:p-8">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-white">Chat</h1>
        </div>
        <div className="space-y-4">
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
                  "max-w-[80%] rounded-2xl px-4 py-2",
                  message.role === "user"
                    ? "bg-blue-600 text-white rounded-tr-none"
                    : "bg-[#242424] text-white rounded-tl-none"
                )}
              >
                <div className="prose prose-invert break-words">
                  {message.role === 'assistant' ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {message.content}
                    </ReactMarkdown>
                  ) : (
                    message.content
                  )}
                </div>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex w-full justify-start">
              <div className="flex gap-1 px-4 py-2">
                <div className="h-2 w-2 rounded-full bg-gray-500 animate-bounce [animation-delay:-0.3s]" />
                <div className="h-2 w-2 rounded-full bg-gray-500 animate-bounce [animation-delay:-0.15s]" />
                <div className="h-2 w-2 rounded-full bg-gray-500 animate-bounce" />
              </div>
            </div>
          )}
        </div>
      </div>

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
            disabled={isLoading}
            className="bg-white text-black hover:bg-gray-200"
          >
            Send
          </Button>
        </form>
      </div>
    </div>
  );
} 