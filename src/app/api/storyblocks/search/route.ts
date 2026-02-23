import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import type {
  StoryblocksMediaType,
  StoryblocksSearchResponse,
  StoryblocksSearchResultItem,
} from "@/types/stock-media";
import {
  createStoryblocksAuthParams,
  getStoryblocksCredentials,
  getStoryblocksPrefixUrl,
} from "../_lib/auth";

export const runtime = "nodejs";

type UrlCandidate = {
  keyPath: string;
  value: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const toFiniteNumber = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
};

const pickFirstString = (
  source: Record<string, unknown>,
  keys: string[],
): string | null => {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return null;
};

const pickFirstNumber = (
  source: Record<string, unknown>,
  keys: string[],
): number | null => {
  for (const key of keys) {
    const value = toFiniteNumber(source[key]);
    if (value !== null) return value;
  }
  return null;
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

const pickBestUrl = (
  candidates: UrlCandidate[],
  options: {
    extensions?: RegExp;
    keyHints?: RegExp;
    excludeHints?: RegExp;
  },
): string | null => {
  const filtered = candidates.filter((candidate) => {
    const keyMatches = options.keyHints ? options.keyHints.test(candidate.keyPath) : true;
    const extMatches = options.extensions
      ? options.extensions.test(candidate.value)
      : true;
    const excluded = options.excludeHints
      ? options.excludeHints.test(candidate.keyPath)
      : false;
    return keyMatches && extMatches && !excluded;
  });

  return filtered[0]?.value ?? null;
};

const resolveDurationSec = (item: Record<string, unknown>): number | null => {
  const duration = pickFirstNumber(item, [
    "duration",
    "durationSeconds",
    "previewDuration",
    "length",
  ]);
  if (duration === null) return null;
  if (duration > 10_000) {
    return duration / 1000;
  }
  return duration;
};

const normalizeResult = (
  rawItem: unknown,
  mediaType: StoryblocksMediaType,
): StoryblocksSearchResultItem | null => {
  if (!isRecord(rawItem)) return null;

  const idValue =
    pickFirstString(rawItem, ["id", "stockItemId", "itemId"]) ??
    (() => {
      const numericId = pickFirstNumber(rawItem, ["id", "stockItemId", "itemId"]);
      return numericId !== null ? String(numericId) : null;
    })();

  if (!idValue) return null;

  const urlCandidates = collectUrlCandidates(rawItem);
  const imageUrlExt = /\.(png|jpe?g|webp|gif|bmp|avif)(?:[?#].*)?$/i;
  const videoUrlExt = /\.(mp4|mov|m4v|webm|m3u8)(?:[?#].*)?$/i;
  const audioUrlExt = /\.(mp3|wav|aac|m4a|ogg|flac)(?:[?#].*)?$/i;

  let directUrl: string | null = null;
  if (mediaType === "image") {
    directUrl =
      pickBestUrl(urlCandidates, {
        keyHints: /(comp|large|preview|thumb|image)/i,
        extensions: imageUrlExt,
      }) ??
      pickBestUrl(urlCandidates, { extensions: imageUrlExt });
  } else if (mediaType === "video") {
    directUrl =
      pickBestUrl(urlCandidates, {
        keyHints: /(preview|mp4|small|sd|hd|720|1080|url)/i,
        extensions: videoUrlExt,
        excludeHints: /(thumbnail|poster|image)/i,
      }) ??
      pickBestUrl(urlCandidates, { extensions: videoUrlExt });
  } else {
    directUrl =
      pickBestUrl(urlCandidates, {
        keyHints: /(preview|sample|audio|mp3|wav|url)/i,
        extensions: audioUrlExt,
      }) ??
      pickBestUrl(urlCandidates, { extensions: audioUrlExt });
  }

  const thumbnailUrl =
    pickBestUrl(urlCandidates, {
      keyHints: /(thumb|thumbnail|poster|image|preview)/i,
      extensions: imageUrlExt,
    }) ?? (mediaType === "image" ? directUrl : null);

  const title =
    pickFirstString(rawItem, [
      "title",
      "name",
      "shortDescription",
      "description",
      "headline",
    ]) ?? `Storyblocks ${mediaType} ${idValue}`;

  const width = pickFirstNumber(rawItem, ["width", "previewWidth", "imageWidth"]);
  const height = pickFirstNumber(rawItem, ["height", "previewHeight", "imageHeight"]);

  return {
    provider: "storyblocks",
    id: idValue,
    mediaType,
    title,
    directUrl,
    thumbnailUrl,
    trickplayUrl: null,
    durationSec: resolveDurationSec(rawItem),
    width,
    height,
  };
};

const getSearchResultsArray = (payload: unknown): unknown[] => {
  if (!payload) return [];
  if (isRecord(payload)) {
    if (Array.isArray(payload.results)) return payload.results;
    if (isRecord(payload.data) && Array.isArray(payload.data.results)) {
      return payload.data.results;
    }
  }
  return [];
};

export async function GET(request: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    let privateKey: string;
    let publicKey: string;
    try {
      ({ privateKey, publicKey } = getStoryblocksCredentials());
    } catch (error) {
      return NextResponse.json(
        {
          message:
            error instanceof Error ? error.message : "Storyblocks API is not configured",
        },
        { status: 503 },
      );
    }

    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() ?? "";
    const mediaTypeParam = searchParams.get("mediaType");
    const projectIdParam = searchParams.get("projectId") ?? "0";
    const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
    const pageSize = Math.min(
      50,
      Math.max(1, Number(searchParams.get("pageSize") ?? "25") || 25),
    );

    if (!q) {
      return NextResponse.json({ message: "Missing q" }, { status: 400 });
    }

    if (
      mediaTypeParam !== "video" &&
      mediaTypeParam !== "image" &&
      mediaTypeParam !== "music" &&
      mediaTypeParam !== "sfx"
    ) {
      return NextResponse.json(
        { message: "Invalid mediaType" },
        { status: 400 },
      );
    }

    const mediaType = mediaTypeParam as StoryblocksMediaType;
    const prefixUrl = getStoryblocksPrefixUrl(mediaType);
    const endpointPath = "search";

    const upstreamParams = new URLSearchParams({
      ...createStoryblocksAuthParams({
        prefixUrl,
        endpointPath,
        publicKey,
        privateKey,
      }),
      keywords: q,
      page: String(page),
      num_results: String(pageSize),
      user_id: userId,
      project_id: `clik-${projectIdParam}`,
    });

    if (mediaType === "music") {
      upstreamParams.set("content_type", "music");
    }
    if (mediaType === "sfx") {
      upstreamParams.set("content_type", "sfx");
    }

    const upstream = await fetch(`${prefixUrl}/${endpointPath}?${upstreamParams}`, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    });

    const text = await upstream.text();
    const sanitized = text.replace(/\u0000/g, "");
    const parsed = JSON.parse(sanitized) as unknown;

    if (!upstream.ok) {
      return NextResponse.json(
        { message: "Storyblocks search failed", details: parsed },
        { status: upstream.status },
      );
    }

    const rawResults = getSearchResultsArray(parsed);
    const results = rawResults
      .map((item) => normalizeResult(item, mediaType))
      .filter((item): item is StoryblocksSearchResultItem => item !== null);

    const totalResults =
      (isRecord(parsed) &&
        (toFiniteNumber(parsed.totalResults) ??
          toFiniteNumber(parsed.total_results) ??
          (isRecord(parsed.pagination)
            ? toFiniteNumber(parsed.pagination.totalResults)
            : null))) ||
      null;

    const response: StoryblocksSearchResponse = {
      results,
      page,
      totalResults,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Storyblocks search route error:", error);
    return NextResponse.json(
      {
        message:
          error instanceof Error ? error.message : "Unexpected server error",
      },
      { status: 500 },
    );
  }
}
