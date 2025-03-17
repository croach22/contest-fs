/* eslint-disable @typescript-eslint/no-explicit-any */

import { ENDPOINTS } from "@/app/api/config/endpoints";
import apiService from "./api.service";

export interface PaginationInfo {
  limitPerPage: number;
  totalResults: number;
  pageExpiredAt: string;
  nextPageToken: string | null;
  prevPageToken: string | null;
}

export interface MixpeekPaginationInfo {
  page: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
}

export interface ClipResult {
  confidence: ConfidenceType;
  end: number;
  externalId: string;
  score: number;
  start: number;
  text: string;
  thumbnailUrl: string;
  fileId: number;
  filename: string;
  fileSizeBytes: number;
  created_time: string;
}

export interface MixpeekClipResult {
  confidence: ConfidenceType;
  end: number;
  start: number;
  score: number;
  text: string;
  thumbnailUrl: string;
  fileId: number;
  externalId: string;
  created_time: string;
  filename: string;
  fileSizeBytes: number;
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

export interface MixpeekClipSearchResponse {
  results: MixpeekClipResult[];
  pagination: MixpeekPaginationInfo;
}

export type QueryType = "conversation" | "transcript" | "visual";
export type FilterType = "old" | "new" | "a-z" | "z-a" | "";
export type ConfidenceType = "low" | "medium" | "high";

class SearchService {
  /**
   * Get clip-level search results
   */
  async getClipSearchResults(
    query: string,
    queryType: QueryType,
    organizationId: string,
    pageSize: number,
    externalId?: string,
    pageToken?: string,
    filter?: FilterType,
  ): Promise<ClipSearchResponse | undefined> {
    const params: Record<string, any> = {
      q: query,
      queryType,
      organizationId,
      pageSize: String(pageSize),
    };

    if (pageToken) {
      params.pageToken = pageToken;
    }

    if (filter) {
      params.filter = filter;
    }

    if (externalId) {
      params.externalId = externalId;
    }

    const endpoint = `${ENDPOINTS.SEARCH}/clip`;
    const response = await apiService.get<ClipSearchResponse>(endpoint, params);

    return response.data;
  }

  /**
   * Get video-level search results
   */
  async getVideoSearchResults(
    query: string,
    queryType: QueryType,
    organizationId: string,
    pageSize: number,
    externalId?: string,
    pageToken?: string,
    filter?: FilterType,
  ): Promise<VideoSearchResponse | undefined> {
    const params: Record<string, any> = {
      q: query,
      queryType,
      organizationId,
      pageSize: String(pageSize),
      pageToken: pageToken ?? "",
      filter: filter ?? "",
    };

    if (externalId) {
      params.externalId = externalId;
    }

    const endpoint = `${ENDPOINTS.SEARCH}/video`;
    const response = await apiService.get<VideoSearchResponse>(
      endpoint,
      params,
    );

    return response.data;
  }

  /**
   * Get Mixpeek clip-level search results
   */
  async getMixpeekClipSearchResults(
    query: string,
    queryType: "conversation" | "visual",
    organizationId: string,
    pageSize: number,
    fileId?: number,
    page?: number,
    filter?: FilterType,
    groupByAsset: boolean = false,
  ): Promise<MixpeekClipSearchResponse | undefined> {
    const params: Record<string, any> = {
      q: query,
      queryType,
      organizationId,
      pageSize: String(pageSize),
      page: String(page ?? 1),
      filter: filter ?? "",
      groupByAsset: String(groupByAsset),
    };

    if (fileId) {
      params.fileId = String(fileId);
    }

    const endpoint = `${ENDPOINTS.SEARCH}/mixpeek/clip`;
    const response = await apiService.get<MixpeekClipSearchResponse>(
      endpoint,
      params,
    );

    return response.data;
  }
}

const searchService = new SearchService();
export default searchService;
