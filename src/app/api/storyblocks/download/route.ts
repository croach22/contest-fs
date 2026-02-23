import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import type { StoryblocksMediaType } from "@/types/stock-media";
import { getStoryblocksCredentials } from "../_lib/auth";
import { fetchStoryblocksLicensedUrl } from "../_lib/download";

export const runtime = "nodejs";

type DownloadRequestBody = {
  assetId?: string;
  mediaType?: StoryblocksMediaType;
  projectId?: number;
};

export async function POST(request: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json().catch(() => ({}))) as DownloadRequestBody;
    const assetId = body.assetId?.trim();
    const mediaType = body.mediaType;
    const projectId = body.projectId;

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
          message: err.message ?? "Storyblocks download request failed",
          details: err.details,
        },
        { status: err.status ?? 500 },
      );
    }

    return NextResponse.json({
      assetId,
      mediaType,
      licensedUrl,
    });
  } catch (error) {
    console.error("Storyblocks download route error:", error);
    return NextResponse.json(
      {
        message:
          error instanceof Error ? error.message : "Unexpected server error",
      },
      { status: 500 },
    );
  }
}
