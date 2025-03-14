"use client";

import { useState, useEffect } from "react";
import { Icon } from "@iconify/react/dist/iconify.js";
import type { Project, ProjectClip } from "@/types/project";
import searchService, { ClipSearchResponse, MixpeekClipSearchResponse } from "@/services/search.service";
import { useAuthContext } from "@/context/auth.context";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import ClipSearchCard from "./clip-search-card";

interface Chapter {
  id: string;
  title: string;
  description: string;
  timestamp: number;
}

interface AlternateTake {
  id: string;
  title: string;
  thumbnail: string;
  duration: number;
  relevanceScore: number;
  assetId: number | string;
}

interface AlternateTakesProps {
  project: Project;
  chapter: ProjectClip | null;
  onAddToTimeline?: (take: AlternateTake) => void;
}

// Define search provider type
type SearchProvider = "twelvelabs" | "mixpeek";

const PAGE_SIZE = 25
const placeholderClip = "/default-thumbnail.jpg";

export default function AlternateTakes({ 
  project, 
  chapter,
  onAddToTimeline
}: Readonly<AlternateTakesProps>) {
  const [alternateTakes, setAlternateTakes] = useState<AlternateTake[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchProvider, setSearchProvider] = useState<SearchProvider>("twelvelabs");
  const { organizationDetails } = useAuthContext();

  useEffect(() => {
    const fetchAlternateTakes = async () => {
      if (chapter && organizationDetails?.id) {
        setIsLoading(true);
        
        const query = chapter.overview;
        if (!query) {
          setAlternateTakes([]);
          setIsLoading(false);
          return;
        }
        
        if (searchProvider === "twelvelabs") {
          try {
            await searchService.getClipSearchResults(
              query,
              "visual",
              organizationDetails.id,
              PAGE_SIZE)
              .then((response: ClipSearchResponse | undefined) => {
                const takes: AlternateTake[] = response?.data.results.map((item, index) => ({
                  id: `take-${index}-${item.fileId}`,
                  title: item.filename,
                  thumbnail: item.thumbnailUrl,
                  duration: (item.end - item.start),
                  relevanceScore: item.score,
                  assetId: item.fileId,
                })) ?? [];
                
                setAlternateTakes(takes);
                setIsLoading(false);
              })
              .catch((error) => {
                // Handle failure
                console.error("Error fetching alternate takes:", error);
                setAlternateTakes([]);
                setIsLoading(false);
              });
          } catch (error) {
            console.error("Error in search request:", error);
            setAlternateTakes([]);
            setIsLoading(false);
          }
        } else {
          // Use Mixpeek search
          try {
            await searchService.getMixpeekClipSearchResults(
              query,
              "visual",
              organizationDetails.id,
              PAGE_SIZE,
            )
            .then((response: MixpeekClipSearchResponse | undefined) => {
              // Transform the search results into AlternateTake format
              const takes: AlternateTake[] = response?.data.results.map((item, index) => ({
                id: `take-${index}-${item.fileId}`,
                title: item.filename,
                thumbnail: item.thumbnailUrl,
                duration: (item.end - item.start),
                relevanceScore: item.score,
                assetId: item.fileId,
              })) ?? [];
              
              setAlternateTakes(takes);
              setIsLoading(false);
            })
            .catch((error) => {
              // Handle failure
              console.error("Error fetching alternate takes:", error);
              setAlternateTakes([]);
              setIsLoading(false);
            });
          } catch (error) {
            console.error("Error in Mixpeek search request:", error);
            setAlternateTakes([]);
            setIsLoading(false);
          }
        }
      }
    };

    fetchAlternateTakes();
  }, [chapter, organizationDetails, searchProvider]);

  const handleAddToTimeline = (take: AlternateTake) => {
    if (onAddToTimeline) {
      onAddToTimeline(take);
    }
  };

  if (!chapter) {
    return (
      <div className="flex items-center justify-center h-full bg-neutral-900 text-neutral-400">
        <p>No chapter selected</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden bg-neutral-900">
      {/* Header with Chapter Info */}
      <div className="p-4 border-b border-neutral-700">
        <div className="flex items-center justify-between gap-2 mb-1">
          <h2 className="text-lg font-medium text-white">Alternative Takes</h2>
          
          {/* Search Provider Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-2 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-md text-white text-sm">
              {searchProvider === "twelvelabs" ? "TwelveLabs" : "Mixpeek"}
              <Icon icon="heroicons:chevron-down" className="ml-1" />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-neutral-800 border-neutral-700">
              <DropdownMenuItem 
                className="text-white hover:!bg-neutral-700"
                onClick={() => setSearchProvider("twelvelabs")}
              >
                TwelveLabs
              </DropdownMenuItem>
              <DropdownMenuItem 
                className="text-white hover:!bg-neutral-700"
                onClick={() => setSearchProvider("mixpeek")}
              >
                Mixpeek
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <p className="text-sm text-neutral-400">
          Based on: <span className="text-white">{chapter.overview || `Chapter ${chapter.asset_id}`}</span>
        </p>
      </div>

      {/* Alternate Takes Grid */}
      <div className="p-4 flex-grow overflow-y-auto">
        {isLoading ? (
          <div className="flex justify-center items-center h-32">
            <div className="animate-spin h-8 w-8 border-2 border-neutral-400 rounded-full border-t-transparent"></div>
          </div>
        ) : alternateTakes.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {alternateTakes.map((take) => (
              <ClipSearchCard
                key={take.id}
                title={take.title}
                thumbnail={take.thumbnail}
                duration={take.duration}
                relevanceScore={take.relevanceScore}
                onSelect={() => handleAddToTimeline(take)}
              />
            ))}
          </div>
        ) : (
          <div className="text-center text-neutral-400 py-8">
            <p>No alternate takes found</p>
            <p className="text-sm mt-2">Try changing the search provider or selecting a different chapter</p>
          </div>
        )}
      </div>
      
      {/* Footer with Actions */}
      <div className="p-4 border-t border-neutral-700">
        <Button 
          variant="default" 
          className="w-full bg-blue-600 hover:bg-blue-700 text-white"
          disabled={alternateTakes.length === 0}
        >
          <Icon icon="heroicons:sparkles" className="mr-2 h-4 w-4" />
          Generate More Alternatives
        </Button>
      </div>
    </div>
  );
}
