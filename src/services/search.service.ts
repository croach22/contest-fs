/* eslint-disable @typescript-eslint/no-explicit-any */

import { ENDPOINTS } from "@/app/api/config/endpoints";
import apiService from "./api.service";
import { Asset } from "@/types/asset";
import { SearchMode } from "@/types/search";

export interface PaginationInfo {
  limitPerPage: number;
  totalResults: number;
  pageExpiredAt: string;
  nextPageToken: string | null;
  prevPageToken: string | null;
}

export interface PaginationInfo {
  page: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
}

export interface ClipResult {
  confidence: ConfidenceType;
  created_time: string;
  end: number;
  externalId: string;
  fileId: number;
  filename: string;
  fileSizeBytes: number;
  score: number;
  start: number;
  text: string;
  thumbnailUrl: string;
  variants: Asset["variants"];
}

export interface TranscriptionWord {
  end: number;
  start: number;
  value: string;
}

export interface Transcription {
  words: TranscriptionWord[];
}

export interface VideoResult {
  externalId: string;
  clips: {
    confidence: number;
    end: number;
    externalId: string;
    score: number;
    start: number;
    text: string;
    thumbnailUrl: string;
  }[];
  fileId: number;
  filename: string;
  fileSizeBytes: number;
  variants: Record<string, unknown>;
  transcription: Transcription;
  created_time: string;
}

// Define response types
export interface ClipSearchResponse {
  results: ClipResult[];
  pagination: PaginationInfo;
}

export interface VideoSearchResponse {
  message: string;
  data: {
    results: VideoResult[];
    pagination: PaginationInfo;
  };
}

export interface ClipSearchResponse {
  results: ClipResult[];
  pagination: PaginationInfo;
}

export type QueryType = SearchMode | "transcript";
export type FilterType = "old" | "new" | "a-z" | "z-a" | "";
export type ConfidenceType = "low" | "medium" | "high";

class SearchService {
  /**
   * Get Mixpeek clip-level search results
   */
  async getClipSearchResults(
    query: string,
    queryType: SearchMode,
    organizationId: string,
    pageSize: number,
    fileIds?: number[],
    albumId?: number,
    page?: number,
    filter?: FilterType,
    groupByAsset: boolean = false,
  ): Promise<ClipSearchResponse | undefined> {
    const params: Record<string, any> = {
      q: query,
      queryType,
      organizationId,
      pageSize: String(pageSize),
      page: String(page ?? 1),
      filter,
      groupByAsset: String(groupByAsset),
      fileIds,
      albumId,
      searchProvider: queryType === "conversation" ? "pg" : "mixpeek",
    };

    const endpoint = `${ENDPOINTS.SEARCH}/clip`;
    const response = await apiService.get<ClipSearchResponse>(endpoint, params);

    return response.data;
  }
}

const searchService = new SearchService();
export default searchService;
