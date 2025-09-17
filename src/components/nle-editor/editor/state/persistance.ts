import { AssetState } from "../assets/assets";
import { FEATURE_SAVE_BUTTON } from "../flags";
import { hasAssetsWithErrors } from "../utils/asset-status-utils";
import { hasUploadingAssets } from "../utils/upload-status";
import { UndoableState } from "./types";

const key = "remotion-editor-starter-state-v3";

export const loadState = (): UndoableState | null => {
  if (!FEATURE_SAVE_BUTTON) {
    throw new Error("Save button feature flag is disabled");
  }

  if (typeof localStorage === "undefined") {
    return null;
  }

  const state = localStorage.getItem(key);
  if (!state) {
    return null;
  }

  return JSON.parse(state);
};

export const saveState = (
  state: UndoableState,
  assetStatus: Record<string, AssetState>,
) => {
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
    return;
  }

  // Log state for debugging
  // eslint-disable-next-line no-console
  console.log("Editor state to save:", state);

  // Persist to backend: Parse projectId from URL and call our API route
  const path = typeof window !== "undefined" ? window.location.pathname : "";
  const match = path.match(/\/projects\/(\d+)/);
  const projectId = match ? match[1] : null;

  if (!projectId) {
    localStorage.setItem(key, JSON.stringify(state));
    // eslint-disable-next-line no-console
    console.log("Saved state to Local Storage (no projectId found).", state);
    return;
  }

  void fetch(`/api/projects/${projectId}/remotion`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ state }),
  })
    .then(async (res) => {
      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || "Failed to save");
      }
      localStorage.setItem(key, JSON.stringify(state));
      // eslint-disable-next-line no-console
      console.log("Saved state to backend and Local Storage.", state);
    })
    .catch((err) => {
      // eslint-disable-next-line no-console
      console.error("Failed to save remotion metadata:", err);
      throw err;
    });
};
