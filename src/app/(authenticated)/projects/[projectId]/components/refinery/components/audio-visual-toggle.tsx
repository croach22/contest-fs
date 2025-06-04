"use client";

import { ChevronDown, Eye, Speech } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SearchMode } from "@/types/search";

interface AudioVisualToggleProps {
  value: SearchMode;
  onChange: (value: SearchMode) => void;
  className?: string;
}

export function AudioVisualToggle({
  value,
  onChange,
  className,
}: AudioVisualToggleProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "h-8 w-8 flex items-center gap-1 text-white",
            className,
          )}
        >
          {value === "visual" ? (
            <Eye className="h-4 w-4" />
          ) : (
            <Speech className="h-4 w-4" />
          )}
          <ChevronDown className="h-3 w-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="center" className="text-white bg-neutral-900">
        <DropdownMenuItem
          onClick={() => onChange("visual")}
          className="text-white"
        >
          <Eye className="h-4 w-4 mr-2" />
          Visual
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => onChange("conversation")}
          className="text-white"
        >
          <Speech className="h-4 w-4 mr-2" />
          Conversation
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
