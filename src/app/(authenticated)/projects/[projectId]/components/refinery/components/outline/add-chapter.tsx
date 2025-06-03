"use client";

import { useRef, useState, useEffect } from "react";
import type { ProjectClip } from "@/types/project";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Plus, ArrowUp } from "lucide-react";
import searchService from "@/services/search.service";
import { transformResultsToTakes } from "./helper";
import { useToast } from "@/hooks/use-toast";
import { AudioVisualToggle } from "../audio-visual-toggle";

export const AddChapterSection = ({
  onAddChapter,
  position,
  organizationId,
  assetIds,
}: {
  onAddChapter: (newClip: ProjectClip) => void;
  position: number;
  organizationId: string;
  assetIds: number[];
}) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [searchMode, setSearchMode] = useState<"visual" | "conversation">(
    "visual",
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const sectionRef = useRef<HTMLDivElement>(null);
  const handleClick = () => {
    setIsAdding(true);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (
        sectionRef.current &&
        !sectionRef.current.contains(target) &&
        !target.closest('[role="menuitem"]')
      ) {
        if (inputValue.trim() === "") {
          setIsAdding(false);
        }
        setTimeout(() => {
          setInputValue("");
        }, 1000);
      }
    };

    if (isAdding) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isAdding, inputValue]);

  const search = async (overview: string) => {
    const newClip: ProjectClip = {
      start_time: 0,
      end_time: 5,
      overview: inputValue,
      id: -1,
      asset_id: -1,
      position,
      search_mode: searchMode,
    };
    try {
      setIsLoading(true);
      const res = await searchService.getClipSearchResults(
        overview,
        searchMode,
        organizationId,
        1,
        assetIds,
      );
      const takes = transformResultsToTakes(res?.results ?? [], newClip);
      if (takes.length > 0) {
        onAddChapter({
          ...newClip,
          start_time: takes[0].startTime,
          end_time: takes[0].endTime,
          asset_id: takes[0].assetId,
        });
      } else {
        throw new Error("No takes found");
      }
    } catch (err) {
      toast({
        title: "Error adding chapter",
        description: "No takes found, try updating your chapter description.",
      });
      console.error("Error fetching alternate takes →", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClipAdd = () => {
    search(inputValue).then(() => {
      setInputValue("");
      setIsAdding(false);
    });
  };
  return (
    <div
      className={cn(
        !isAdding && "h-4 hover:h-10",
        "w-full flex justify-center group transition-all",
      )}
    >
      {!isAdding && (
        <Button
          size="sm"
          variant="outline"
          className="bg-transparent border-none text-white text-xs rounded-full group-hover:h-10 h-0 overflow-hidden transition-all"
          onClick={handleClick}
        >
          <Plus className="w-4 h-4 mr-1" />
          Add a New Chapter
        </Button>
      )}
      {isAdding && (
        <div
          ref={sectionRef}
          className="flex h-10 py-2 px-4 w-full border-white border text-xs rounded-lg justify-between my-2"
        >
          <div className="flex items-center">
            <AudioVisualToggle
              value={searchMode}
              onChange={(
                value: "visual" | "conversation",
                e?: React.MouseEvent,
              ) => {
                e?.stopPropagation();
                setSearchMode(value);
              }}
            />
          </div>
          <input
            type="text"
            disabled={isLoading}
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleClipAdd();
              }
              if (e.key === "Escape") {
                setIsAdding(false);
              }
            }}
            autoFocus
            placeholder="Enter a prompt to add a section here..."
            className="bg-transparent border border-none focus:outline-none text-white placeholder:text-neutral-400 px-1 py-3 rounded resize-none w-full"
          />
          <Button
            disabled={isLoading}
            className="text-xs bg-white hover:neutral-300 text-black p-2 rounded-full h-auto w-auto disabled:opacity-50"
            onClick={() => {
              handleClipAdd();
            }}
          >
            {!isLoading ? (
              <ArrowUp className="w-4 h-4" />
            ) : (
              <div className="animate-spin w-4 h-4 border-2 border-t-transparent border-black rounded-full" />
            )}
          </Button>
        </div>
      )}
    </div>
  );
};
