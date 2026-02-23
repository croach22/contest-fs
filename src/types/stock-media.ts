export type StoryblocksMediaType = "video" | "image" | "music" | "sfx";

export interface StoryblocksSearchResultItem {
  provider: "storyblocks";
  id: string;
  mediaType: StoryblocksMediaType;
  title: string;
  directUrl: string | null;
  thumbnailUrl: string | null;
  trickplayUrl: string | null;
  durationSec: number | null;
  width: number | null;
  height: number | null;
}

export interface StoryblocksSearchResponse {
  results: StoryblocksSearchResultItem[];
  page: number;
  totalResults: number | null;
}

export interface StoryblocksDownloadResponse {
  assetId: string;
  mediaType: StoryblocksMediaType;
  licensedUrl: string;
}
