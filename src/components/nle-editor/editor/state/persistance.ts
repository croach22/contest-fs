import { AssetState } from "../assets/assets";
import { FEATURE_SAVE_BUTTON } from "../flags";
import { hasAssetsWithErrors } from "../utils/asset-status-utils";
import { hasUploadingAssets } from "../utils/upload-status";
import { UndoableState } from "./types";

const STORAGE_KEY_PREFIX = "remotion-state";
const PROJECT_PATH_REGEX = /\/projects\/([^/]+)/;

const getProjectIdFromPath = (): string | null => {
  if (typeof window === "undefined") {
    return null;
  }

  const match = window.location.pathname.match(PROJECT_PATH_REGEX);
  if (!match) {
    return null;
  }

  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
};

const getScopedStorageKey = (projectId: string | null): string => {
  return projectId ? `${STORAGE_KEY_PREFIX}:${projectId}` : STORAGE_KEY_PREFIX;
};

const readUndoableState = (value: string | null): UndoableState | null => {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as UndoableState;
  } catch {
    return null;
  }
};

const readScopedState = (projectId: string | null): UndoableState | null => {
  if (typeof localStorage === "undefined") {
    return null;
  }

  return readUndoableState(
    localStorage.getItem(getScopedStorageKey(projectId)),
  );
};

const persistScopedState = (
  projectId: string | null,
  state: UndoableState,
): void => {
  if (typeof localStorage === "undefined") {
    return;
  }

  const serializedState = JSON.stringify(state);
  localStorage.setItem(getScopedStorageKey(projectId), serializedState);
};

export const loadState = (): UndoableState | null => {
  if (!FEATURE_SAVE_BUTTON) {
    throw new Error("Save button feature flag is disabled");
  }

  if (typeof localStorage === "undefined") {
    return null;
  }

  const projectId = getProjectIdFromPath();
  return readScopedState(projectId);
};

export const saveState = async (
  state: UndoableState,
  assetStatus: Record<string, AssetState>,
): Promise<{ modified_time: string } | null> => {
  if (!FEATURE_SAVE_BUTTON) {
    throw new Error("Save button feature flag is disabled");
  }

  const assetsUploading = hasUploadingAssets(assetStatus);
  if (assetsUploading) {
    throw new Error(
      "Cannot save while assets are getting uploaded to the cloud",
    );
  }

  if (hasAssetsWithErrors(assetStatus)) {
    throw new Error(
      "Cannot save: Some assets have errors. Please fix them before saving.",
    );
  }

  // Log state for debugging
  // eslint-disable-next-line no-console
  console.log("Editor state to save:", state);

  // Persist to backend: Parse projectId from URL and call our API route
  const projectId = getProjectIdFromPath();

  if (!projectId) {
    persistScopedState(projectId, state);
    // eslint-disable-next-line no-console
    console.log("Saved state to Local Storage (no projectId found).", state);
    return null;
  }

  try {
    const res = await fetch(`/api/projects/${projectId}/remotion`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ state }),
    });

    if (!res.ok) {
      const msg = await res.text();
      throw new Error(msg || "Failed to save");
    }

    const updatedProject = await res.json();
    persistScopedState(projectId, state);

    return {
      modified_time: updatedProject.data.modified_time,
    };
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("Failed to save remotion metadata:", err);
    throw err;
  }
};
