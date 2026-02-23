import type { StoryblocksMediaType } from "@/types/stock-media";
import {
  createStoryblocksAuthParams,
  getStoryblocksCredentials,
  getStoryblocksPrefixUrl,
} from "./auth";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

type UrlCandidate = {
  keyPath: string;
  value: string;
};

const collectUrlCandidates = (
  value: unknown,
  path = "",
  seen = new WeakSet<object>(),
): UrlCandidate[] => {
  if (typeof value === "string") {
    if (/^https?:\/\//i.test(value)) {
      return [{ keyPath: path.toLowerCase(), value }];
    }
    return [];
  }

  if (!isRecord(value) && !Array.isArray(value)) {
    return [];
  }

  if (typeof value === "object" && value !== null) {
    if (seen.has(value)) return [];
    seen.add(value);
  }

  const results: UrlCandidate[] = [];
  if (Array.isArray(value)) {
    value.forEach((entry, idx) => {
      results.push(...collectUrlCandidates(entry, `${path}[${idx}]`, seen));
    });
    return results;
  }

  for (const [key, child] of Object.entries(value)) {
    const nextPath = path ? `${path}.${key}` : key;
    results.push(...collectUrlCandidates(child, nextPath, seen));
  }

  return results;
};

const pickLicensedUrl = (
  payload: unknown,
  mediaType: StoryblocksMediaType,
): string | null => {
  const candidates = collectUrlCandidates(payload);
  const mediaExtensionPattern =
    mediaType === "image"
      ? /\.(png|jpe?g|webp|gif|bmp|avif)(?:[?#].*)?$/i
      : mediaType === "music" || mediaType === "sfx"
        ? /\.(mp3|wav|aac|m4a|ogg|flac)(?:[?#].*)?$/i
        : /\.(mp4|mov|m4v|webm|m3u8)(?:[?#].*)?$/i;

  const preferred = candidates.find((c) => {
    if (/(thumbnail|thumb|poster|preview_image|image_url)/i.test(c.keyPath)) {
      return false;
    }
    const keyLooksLikeDownload = /(download|licensed|original|source|file)/i.test(
      c.keyPath,
    );
    return keyLooksLikeDownload || mediaExtensionPattern.test(c.value);
  })?.value;

  if (preferred) return preferred;

  return (
    candidates.find(
      (c) =>
        !/(thumbnail|thumb|poster)/i.test(c.keyPath) &&
        mediaExtensionPattern.test(c.value),
    )?.value ??
    candidates.find((c) => !/(thumbnail|thumb|poster)/i.test(c.keyPath))
      ?.value ??
    candidates[0]?.value ??
    null
  );
};

export const fetchStoryblocksLicensedUrl = async ({
  assetId,
  mediaType,
  userId,
  projectId,
}: {
  assetId: string;
  mediaType: StoryblocksMediaType;
  userId: string;
  projectId?: number;
}): Promise<{ licensedUrl: string; raw: unknown }> => {
  const { privateKey, publicKey } = getStoryblocksCredentials();
  const prefixUrl = getStoryblocksPrefixUrl(mediaType);
  const endpointPath = `stock-item/download/${encodeURIComponent(assetId)}`;

  const upstreamParams = new URLSearchParams({
    ...createStoryblocksAuthParams({
      prefixUrl,
      endpointPath,
      publicKey,
      privateKey,
    }),
    user_id: userId,
    project_id: `clik-${String(projectId ?? 0)}`,
  });

  if (mediaType === "music") {
    upstreamParams.set("content_type", "music");
  }
  if (mediaType === "sfx") {
    upstreamParams.set("content_type", "sound_effects");
  }

  const upstream = await fetch(`${prefixUrl}/${endpointPath}?${upstreamParams}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const text = await upstream.text();
  const parsed = JSON.parse(text.replace(/\u0000/g, "")) as unknown;

  if (!upstream.ok) {
    const error = new Error("Storyblocks download request failed");
    (error as Error & { status?: number; details?: unknown }).status =
      upstream.status;
    (error as Error & { status?: number; details?: unknown }).details = parsed;
    throw error;
  }

  const licensedUrl = pickLicensedUrl(parsed, mediaType);
  if (!licensedUrl) {
    const error = new Error(
      "Storyblocks download response did not include a usable URL",
    );
    (error as Error & { status?: number; details?: unknown }).status = 502;
    (error as Error & { status?: number; details?: unknown }).details = parsed;
    throw error;
  }

  return { licensedUrl, raw: parsed };
};

