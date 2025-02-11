"use client";

import { useChat } from "ai/react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Chat() {
  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat();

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
                "flex w-full items-start gap-2 rounded-lg p-4",
                message.role === "user"
                  ? "ml-auto bg-[#393939] text-white"
                  : "bg-[#242424] text-white"
              )}
            >
              <div className="flex-1 space-y-2">
                <div className="prose prose-invert min-w-0">
                  {message.content}
                </div>
              </div>
            </div>
          ))}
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