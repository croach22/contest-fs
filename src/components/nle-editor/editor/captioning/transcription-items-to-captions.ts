import { Caption } from "@remotion/captions";
import { TranscriptItem } from "./transcription-map-context";

const toMilliseconds = (value: string | undefined): number | null => {
  if (!value) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  return Math.round(parsed * 1000);
};

const toConfidence = (value: string | undefined): number | null => {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export const transcriptionItemsToCaptions = (
  items: TranscriptItem[],
): Caption[] => {
  return items.reduce<Caption[]>((captions, item) => {
    if (item.type === "pronunciation") {
      const text = item.alternatives?.[0]?.content?.trim();
      const startMs = toMilliseconds(item.start_time);
      const endMs = toMilliseconds(item.end_time);
      if (!text || startMs === null || endMs === null) {
        return captions;
      }

      const confidence = toConfidence(item.alternatives?.[0]?.confidence);
      captions.push({
        text: `${items[0] === item ? '' : ' '}${text}`,
        startMs,
        endMs,
        timestampMs: startMs,
        confidence,
      });
      return captions;
    }

    if (item.type === "punctuation" && captions.length > 0) {
      const punctuation = item.alternatives?.[0]?.content ?? "";
      if (!punctuation) {
        return captions;
      }
      const last = captions[captions.length - 1];
      last.text = `${last.text}${punctuation}`;
      return captions;
    }

    return captions;
  }, []);
};
