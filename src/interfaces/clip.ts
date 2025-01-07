import { Confidence } from "@/enums/confidence";

export interface BaseMedia {
  id?: string;
  thumbnailUrl?: string;
  fileId: number;
  text?: string;
  start: number;
  end: number;
  filename: string;
  externalId: string;
  confidence: Confidence;
  score: number;
}

export interface Clip extends BaseMedia {
  id: string;
}

export interface SearchResult extends BaseMedia {
  created_time: string;
  fileSizeBytes: number;
}
