import { Caption } from "@remotion/captions";
import { taskIndicatorRef } from "../action-row/tasks-indicator/tasks-indicator";
import { AudioAsset, VideoAsset } from "../assets/assets";
import { SetState } from "../context-provider";
import { getVideoDetails } from "@/app/api/services/photo";
import type { Asset } from "@/types/asset";
import {
  addCaptioningTask,
  updateCaptioningTask,
} from "../state/actions/set-caption-state";
import { generateRandomId } from "../utils/generate-random-id";
import { transcriptionItemsToCaptions } from "./transcription-items-to-captions";
import type { TranscriptItem } from "./transcription-map-context";

export type CaptioningTaskStatus =
  | {
      type: "extracting-audio";
      src: string;
    }
  | {
      type: "uploading-audio";
      progress: number;
      loadedBytes: number;
      totalBytes: number;
    }
  | {
      type: "captioning";
    }
  | {
      type: "error";
      error: Error;
    }
  | {
      type: "done";
      captions: Caption[];
      doneAt: number;
      captionItemId: string;
    };

export type CaptioningTask = {
  id: string;
  assetId: string;
  filename: string;
  assetType: "video" | "audio";
  status: CaptioningTaskStatus;
  startedAt: number;
  type: "captioning";
};

const fetchAssetByExternalId = async (
  externalId: string | number,
): Promise<Asset> => {
  const numericId =
    typeof externalId === "string"
      ? Number.parseInt(externalId, 10)
      : externalId;

  if (!Number.isFinite(numericId)) {
    throw new Error("Invalid asset identifier provided for captions");
  }

  return await new Promise<Asset>((resolve, reject) => {
    getVideoDetails(
      numericId as number,
      (response: { data?: Asset }) => {
        if (response?.data) {
          resolve(response.data);
        } else {
          reject(new Error("Could not load asset details"));
        }
      },
      (errorMessage?: string) => {
        reject(new Error(errorMessage ?? "Failed to fetch asset"));
      },
    );
  });
};

export const getCaptions = async ({
  setState,
  asset,
  captionItemId,
  transcriptionItems,
}: {
  setState: SetState;
  asset: AudioAsset | VideoAsset;
  captionItemId: string;
  transcriptionItems?: TranscriptItem[];
}) => {
  const taskId = generateRandomId();
  const transcriptCaptions =
    transcriptionItems && transcriptionItems.length > 0
      ? transcriptionItemsToCaptions(transcriptionItems)
      : null;
  const hasExistingTranscription =
    transcriptCaptions !== null && transcriptCaptions.length > 0;

  try {
    setState({
      commitToUndoStack: false,
      update: (prevState) =>
        addCaptioningTask({
          state: prevState,
          newTask: {
            id: taskId,
            assetId: asset.id,
            filename: asset.filename,
            assetType: asset.type,
            status: { type: "captioning" },
            startedAt: Date.now(),
            type: "captioning",
          },
        }),
    });

    taskIndicatorRef.current?.open();

    if (hasExistingTranscription && transcriptCaptions) {
      setState({
        commitToUndoStack: false,
        update: (prevState) =>
          updateCaptioningTask({
            state: prevState,
            taskId,
            newStatus: {
              type: "done",
              captions: transcriptCaptions,
              doneAt: Date.now(),
              captionItemId,
            },
          }),
      });
      return transcriptCaptions;
    }
    const assetDetails = await fetchAssetByExternalId(asset.id);
    const remoteItems = assetDetails.transcription?.items ?? [];
    const remoteCaptions =
      remoteItems && Array.isArray(remoteItems)
        ? transcriptionItemsToCaptions(
            remoteItems as unknown as TranscriptItem[],
          )
        : [];

    if (remoteCaptions.length === 0) {
      throw new Error("No transcription available for this asset");
    }

    setState({
      commitToUndoStack: false,
      update: (prevState) =>
        updateCaptioningTask({
          state: prevState,
          taskId,
          newStatus: {
            type: "done",
            captions: remoteCaptions,
            doneAt: Date.now(),
            captionItemId,
          },
        }),
    });
    return remoteCaptions;
  } catch (err) {
    setState({
      commitToUndoStack: false,
      update: (prevState) => {
        return updateCaptioningTask({
          state: prevState,
          taskId,
          newStatus: { type: "error", error: err as Error },
        });
      },
    });
  }
};
