import { Confidence } from "@/enums/confidence";
import { ClipResult } from "@/services/search.service";
import { Asset } from "@/types/asset";
import { ProjectClip } from "@/types/project";

export interface AlternateTake {
  id: string;
  assetId: number;
  title: string;
  transcript: string;
  thumbnail: string;
  startTime: number;
  endTime: number;
  confidence: Confidence;
  variants: Asset["variants"];
}

// Helper function to transform search results into takes
export const transformResultsToTakes = (
  results: ClipResult[],
  chapter: ProjectClip,
): AlternateTake[] =>
  results
    .filter(
      (item) =>
        item.fileId !== chapter.asset_id ||
        item.start !== chapter.start_time ||
        item.end !== chapter.end_time,
    )
    .map((item, idx) => ({
      id: `take-${idx}-${item.fileId}`,
      assetId: item.fileId,
      title: item.filename,
      transcript: item.text,
      thumbnail: item.thumbnailUrl,
      startTime: item.start,
      endTime: item.end,
      confidence: item.confidence,
      variants: item.variants,
    }));
