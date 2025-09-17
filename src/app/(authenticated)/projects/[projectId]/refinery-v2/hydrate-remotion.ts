import type { Project } from "@/types/project";
import type { Asset } from "@/types/asset";
import type { UndoableState } from "@/components/nle-editor/editor/state/types";
import type { EditorStarterAsset } from "@/components/nle-editor/editor/assets/assets";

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

const keyFor = (filename: string | undefined, size: number | undefined) =>
  `${(filename ?? "").toLowerCase()}__${size ?? -1}`;

export const hydrateRemotionStateWithRemoteUrls = (
  project: Project,
  state: UndoableState,
): UndoableState => {
  // Build lookup index from project assets by filename+size
  const projectAssets: Asset[] = [
    ...((project.project_assets ?? [])
      .map((pa) => pa.photos)
      .filter(Boolean) as Asset[]),
  ];

  const urlByKey = new Map<string, string>();
  const urlByName = new Map<string, string>();
  for (const a of projectAssets) {
    const url = pickProgressiveUrl(a);
    if (!url) continue;
    const nameKey = (a.filename ?? "").toLowerCase();
    urlByKey.set(keyFor(a.filename, a.file_size_bytes), url);
    if (!urlByName.has(nameKey)) {
      urlByName.set(nameKey, url);
    }
  }

  if (urlByKey.size === 0) return state;

  const nextAssets: Record<string, EditorStarterAsset> = { ...state.assets };
  let changed = false;

  for (const [id, asset] of Object.entries(state.assets)) {
    if (asset.type === "caption" || asset.remoteUrl) continue;
    const k = keyFor(asset.filename, asset.size);
    let remoteUrl = urlByKey.get(k);
    if (!remoteUrl && asset.filename) {
      remoteUrl = urlByName.get(asset.filename.toLowerCase()) ?? undefined;
    }
    if (remoteUrl) {
      nextAssets[id] = {
        ...asset,
        remoteUrl,
        remoteFileKey: "external",
      } as EditorStarterAsset;
      changed = true;
    }
  }

  if (!changed) return state;

  return {
    ...state,
    assets: nextAssets,
  };
};
