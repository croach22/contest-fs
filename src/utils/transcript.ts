import { Transcript } from "@/types/transcript";

export function spliceTranscript(
  transcript: Transcript,
  start: number,
  end: number,
): string {
  return transcript.items
    .filter((item) => item.type === "pronunciation")
    .filter(
      (item) =>
        Number(item.start_time) >= start && Number(item.end_time) <= end,
    )
    .map((item) => item.alternatives[0].content)
    .join(" ");
}
