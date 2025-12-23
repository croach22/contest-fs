import type { Project } from "@/types/project";
import type { Asset } from "@/types/asset";
import type {
  EditorState,
  UndoableState,
} from "@/components/nle-editor/editor/state/types";
import type { EditorStarterAsset } from "@/components/nle-editor/editor/assets/assets";
import { assetKeyFor } from "@/components/nle-editor/remotion/asset-key";

const progressiveOrder: (keyof NonNullable<Asset["variants"]>)[] = [
  "p720",
  "p480",
  "p360",
  "full",
  "p1080",
  "p240",
];

const pickProgressiveUrl = (a: Asset): string | null => {
  const v = a.variants || {};
  for (const k of progressiveOrder) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const anyVar = (v as any)[k];
    if (anyVar && typeof anyVar.video_url === "string" && anyVar.video_url) {
      return anyVar.video_url as string;
    }
  }
  return null;
};

const pick1080pUrl = (a: Asset): string | null => {
  const p1080 = a.variants?.p1080;
  if (p1080 && typeof p1080.video_url === "string" && p1080.video_url) {
    return p1080.video_url;
  }
  return null;
};

const maybeGetFixedMetadata = (
  source: Asset,
  timelineAsset: EditorStarterAsset,
): Partial<EditorStarterAsset> | null => {
  if (!source) return null;

  const meta: Partial<EditorStarterAsset> = {};
  if (
    (!timelineAsset.size || timelineAsset.size <= 0) &&
    source.file_size_bytes
  ) {
    meta.size = source.file_size_bytes;
  }

  if (!timelineAsset.filename && source.filename) {
    meta.filename = source.filename;
  }

  const durationMs =
    source.variants?.p1080?.duration_in_ms ??
    source.variants?.p720?.duration_in_ms ??
    source.variants?.p480?.duration_in_ms ??
    null;

  if (durationMs && durationMs > 0 && "durationInSeconds" in timelineAsset) {
    (meta as Partial<Record<"durationInSeconds", number>>).durationInSeconds =
      durationMs / 1000;
  }

  return Object.keys(meta).length > 0 ? meta : null;
};

export type HydratedStateResult = {
  state: UndoableState;
  assetsUpdated: boolean;
};

export const hydrateRemotionStateWithRemoteUrls = (
  project: Project,
  state: UndoableState,
): HydratedStateResult => {
  const projectAssets: Asset[] = [
    ...((project.project_assets ?? [])
      .map((pa) => pa.photos)
      .filter(Boolean) as Asset[]),
  ];

  if (!projectAssets.length) {
    return { state, assetsUpdated: false };
  }

  const assetIndex = new Map<string, Asset>();
  const assetIndexById = new Map<string, Asset>();
  const indexByName = new Map<string, Asset>();

  for (const asset of projectAssets) {
    assetIndexById.set(String(asset.id), asset);
    const key = assetKeyFor(asset.filename, asset.file_size_bytes);
    if (key) {
      assetIndex.set(key, asset);
    }
    if (asset.filename) {
      const lower = asset.filename.toLowerCase();
      if (!indexByName.has(lower)) {
        indexByName.set(lower, asset);
      }
    }
  }

  const nextAssets: Record<string, EditorStarterAsset> = { ...state.assets };
  const updatedAssetIds: string[] = [];

  for (const [id, timelineAsset] of Object.entries(state.assets)) {
    if (!timelineAsset || timelineAsset.type === "caption") {
      continue;
    }

    const assetIdKey = String(timelineAsset.id ?? id);
    let source = assetIndexById.get(assetIdKey);
    const lookupKey = assetKeyFor(timelineAsset.filename, timelineAsset.size);
    if (!source && lookupKey) {
      source = assetIndex.get(lookupKey);
    }

    if (!source && timelineAsset.filename) {
      source = indexByName.get(timelineAsset.filename.toLowerCase());
    }

    if (!source) {
      continue;
    }

    const remoteUrl =
      pickProgressiveUrl(source) ?? timelineAsset.remoteUrl ?? null;
    const trickplayUrl = source.variants?.hls?.trickplay?.video_url ?? null;
    const highResUrl = pick1080pUrl(source);
    const metadataFix = maybeGetFixedMetadata(source, timelineAsset);
    const waveformIndex = source.variants?.waveform_index ?? null;

    if (
      !remoteUrl &&
      !metadataFix &&
      !trickplayUrl &&
      !highResUrl &&
      !waveformIndex
    ) {
      continue;
    }

    nextAssets[id] = {
      ...timelineAsset,
      ...(remoteUrl
        ? {
            remoteUrl,
            remoteFileKey: "external",
            filename: timelineAsset.filename ?? source.filename ?? undefined,
          }
        : {}),
      ...(trickplayUrl && timelineAsset.type === "video"
        ? { trickplayUrl }
        : {}),
      ...(highResUrl && timelineAsset.type === "video" ? { highResUrl } : {}),
      ...(waveformIndex &&
      (timelineAsset.type === "video" || timelineAsset.type === "audio")
        ? { waveformIndex }
        : {}),
      ...(metadataFix ?? {}),
    } as EditorStarterAsset;

    updatedAssetIds.push(id);
  }

  if (updatedAssetIds.length === 0) {
    return { state, assetsUpdated: false };
  }

  return {
    state: {
      ...state,
      assets: nextAssets,
    },
    assetsUpdated: true,
  };
};

export const applyHydratedState = (
  editorState: EditorState,
  hydration: HydratedStateResult | null,
): EditorState => {
  if (!hydration || !hydration.assetsUpdated) {
    return editorState;
  }

  return {
    ...editorState,
    undoableState: hydration.state,
  };
};
