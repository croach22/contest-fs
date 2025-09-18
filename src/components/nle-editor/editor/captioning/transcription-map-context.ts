import { createContext, useContext } from "react";
import type { Transcript } from "@/types/transcript";

export type TranscriptItem = Transcript["items"][number];
export type TranscriptionMap = Map<string, TranscriptItem[]>;

const defaultMap: TranscriptionMap = new Map();

export const TranscriptionMapContext =
  createContext<TranscriptionMap>(defaultMap);

export const useTranscriptionMap = (): TranscriptionMap => {
  return useContext(TranscriptionMapContext);
};
