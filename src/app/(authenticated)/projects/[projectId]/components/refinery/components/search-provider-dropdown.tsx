"use client";

import { Icon } from "@iconify/react/dist/iconify.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Define search provider type
export type SearchProvider = "twelvelabs" | "mixpeek";

interface SearchProviderDropdownProps {
  searchProvider: SearchProvider;
  onSearchProviderChange: (provider: SearchProvider) => void;
}

export default function SearchProviderDropdown({
  searchProvider,
  onSearchProviderChange,
}: Readonly<SearchProviderDropdownProps>) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-md text-white text-sm">
        {searchProvider === "twelvelabs" ? "Longer" : "Shorter"}
        <Icon icon="heroicons:chevron-down" className="ml-1" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="bg-neutral-800 border-neutral-700">
        <DropdownMenuItem
          className="text-white hover:!bg-neutral-700"
          onClick={() => onSearchProviderChange("twelvelabs")}
        >
          Longer
        </DropdownMenuItem>
        <DropdownMenuItem
          className="text-white hover:!bg-neutral-700"
          onClick={() => onSearchProviderChange("mixpeek")}
        >
          Shorter
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
} 