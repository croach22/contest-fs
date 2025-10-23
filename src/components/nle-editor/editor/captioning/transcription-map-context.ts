import { createContext, useContext } from "react";
import type { Transcript } from "@/types/transcript";

export type TranscriptItem = Transcript["items"][number];
export type TranscriptSegment = Transcript["audio_segments"][number];
export type TranscriptionInfo = {
  assetId: number | string;
  items?: TranscriptItem[];
  segments?: TranscriptSegment[];
};
export type TranscriptionMap = Map<string, TranscriptionInfo>;

const defaultMap: TranscriptionMap = new Map();

export const TranscriptionMapContext =
  createContext<TranscriptionMap>(defaultMap);

export const useTranscriptionMap = (): TranscriptionMap => {
  return useContext(TranscriptionMapContext);
};
