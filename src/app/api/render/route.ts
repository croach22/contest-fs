import {
  renderMediaOnLambda,
  speculateFunctionName,
} from "@remotion/lambda/client";
import { NextResponse } from "next/server";
import type {
  RenderVideoPayload,
  RenderVideoResponse,
} from "@/components/nle-editor/editor/rendering/types";
import { requireServerEnv } from "@/components/nle-editor/editor/utils/server-env";
import { collectFontInfoFromItems } from "@/components/nle-editor/editor/utils/text/collect-font-info-from-items";
import {
  COMP_NAME,
  DISK_SIZE_IN_MB,
  MEM_SIZE_IN_MB,
  SITE_NAME,
  TIMEOUT_IN_SECONDS,
  getEditorExportFileName,
  type VideoCodec,
} from "@/components/nle-editor/remotion/constants";
import type { CompositionWithContextsProps } from "@/components/nle-editor/remotion/main";
import { swapToHighResUrls } from "@/components/nle-editor/editor/rendering/swap-high-res-urls";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const serverEnv = requireServerEnv();
    const body = (await request.json()) as RenderVideoPayload;

    if (!Number.isFinite(body.compositionHeight)) {
      throw new Error("compositionHeight is not a number");
    }
    if (!Number.isFinite(body.compositionWidth)) {
      throw new Error("compositionWidth is not a number");
    }
    if (!Array.isArray(body.tracks)) {
      throw new Error("tracks is not an array");
    }

    const codec: VideoCodec | undefined = body.codec;
    if (!codec || (codec !== "h264" && codec !== "vp8")) {
      throw new Error('codec must be either "h264" or "vp8"');
    }

    // Swap 720p URLs for 1080p URLs for high-quality export
    const highResAssets = swapToHighResUrls(body.assets);

    const inputProps: CompositionWithContextsProps = {
      compositionHeight: body.compositionHeight,
      compositionWidth: body.compositionWidth,
      assets: highResAssets,
      items: body.items,
      tracks: body.tracks,
      fontInfos: collectFontInfoFromItems(Object.values(body.items)),
    };

    const { bucketName, renderId } = await renderMediaOnLambda({
      codec,
      inputProps,
      composition: COMP_NAME,
      functionName: speculateFunctionName({
        diskSizeInMb: DISK_SIZE_IN_MB,
        memorySizeInMb: MEM_SIZE_IN_MB,
        timeoutInSeconds: TIMEOUT_IN_SECONDS,
      }),
      region: serverEnv.REMOTION_AWS_REGION,
      serveUrl: SITE_NAME,
      downloadBehavior: {
        fileName: getEditorExportFileName(codec, body.projectName),
        type: "download",
      },
    });

    const response: RenderVideoResponse = {
      type: "success",
      bucketName,
      renderId,
    };
    return NextResponse.json(response);
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error("Render API error:", e);
    const response: RenderVideoResponse = {
      type: "error",
      error: e instanceof Error ? e.message : "Render service unavailable",
    };
    return NextResponse.json(response, { status: 400 });
  }
}
