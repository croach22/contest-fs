import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import type { StoryblocksMediaType } from "@/types/stock-media";
import { getStoryblocksCredentials } from "../_lib/auth";
import { fetchStoryblocksLicensedUrl } from "../_lib/download";

export const runtime = "nodejs";

type ImportRequestBody = {
  assetId?: string;
  mediaType?: StoryblocksMediaType;
  projectId?: number;
  title?: string;
};

const sanitizeFilename = (name: string) =>
  name
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/[<>:"/\\|?*\u0000]/g, "_")
    .trim();

const extensionByContentType = (contentType: string, mediaType: StoryblocksMediaType) => {
  const normalized = (contentType || "").toLowerCase();
  if (normalized.includes("mp4")) return ".mp4";
  if (normalized.includes("quicktime")) return ".mov";
  if (normalized.includes("webm")) return ".webm";
  if (normalized.includes("mpeg")) return ".mp3";
  if (normalized.includes("wav")) return ".wav";
  if (normalized.includes("aac")) return ".aac";
  if (normalized.includes("ogg")) return ".ogg";
  if (normalized.includes("png")) return ".png";
  if (normalized.includes("webp")) return ".webp";
  if (normalized.includes("gif")) return ".gif";
  if (normalized.includes("jpeg") || normalized.includes("jpg")) return ".jpg";
  return mediaType === "image"
    ? ".jpg"
    : mediaType === "music" || mediaType === "sfx"
      ? ".mp3"
      : ".mp4";
};

const parseFilenameFromHeaders = (contentDisposition: string | null): string | null => {
  if (!contentDisposition) return null;
  const starMatch = contentDisposition.match(/filename\\*=UTF-8''([^;]+)/i);
  if (starMatch?.[1]) {
    return decodeURIComponent(starMatch[1]);
  }
  const plainMatch = contentDisposition.match(/filename=\"?([^\";]+)\"?/i);
  return plainMatch?.[1] ?? null;
};

export async function POST(request: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json().catch(() => ({}))) as ImportRequestBody;
    const assetId = body.assetId?.trim();
    const mediaType = body.mediaType;
    const projectId = body.projectId;
    const title = body.title?.trim() || null;

    if (!assetId) {
      return NextResponse.json({ message: "Missing assetId" }, { status: 400 });
    }
    if (
      mediaType !== "video" &&
      mediaType !== "image" &&
      mediaType !== "music" &&
      mediaType !== "sfx"
    ) {
      return NextResponse.json({ message: "Invalid mediaType" }, { status: 400 });
    }

    try {
      getStoryblocksCredentials();
    } catch (error) {
      return NextResponse.json(
        {
          message:
            error instanceof Error ? error.message : "Storyblocks API is not configured",
        },
        { status: 503 },
      );
    }

    let licensedUrl: string;
    try {
      ({ licensedUrl } = await fetchStoryblocksLicensedUrl({
        assetId,
        mediaType,
        userId,
        projectId,
      }));
    } catch (error) {
      const err = error as Error & { status?: number; details?: unknown };
      return NextResponse.json(
        {
          message: err.message ?? "Failed to license Storyblocks asset",
          details: err.details,
        },
        { status: err.status ?? 500 },
      );
    }

    const upstream = await fetch(licensedUrl, { cache: "no-store" });
    if (!upstream.ok || !upstream.body) {
      return NextResponse.json(
        { message: "Failed to download Storyblocks licensed file" },
        { status: upstream.status || 502 },
      );
    }

    const contentType =
      upstream.headers.get("content-type") ?? "application/octet-stream";
    const headerFilename = parseFilenameFromHeaders(
      upstream.headers.get("content-disposition"),
    );
    const derivedFilename =
      headerFilename ??
      `${sanitizeFilename(title ?? `storyblocks-${assetId}`)}${extensionByContentType(contentType, mediaType)}`;

    return new NextResponse(upstream.body as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${sanitizeFilename(derivedFilename)}"`,
        "X-Storyblocks-Filename": sanitizeFilename(derivedFilename),
      },
    });
  } catch (error) {
    console.error("Storyblocks import route error:", error);
    return NextResponse.json(
      {
        message:
          error instanceof Error ? error.message : "Unexpected server error",
      },
      { status: 500 },
    );
  }
}

