import React, { ComponentProps, PropsWithChildren, useMemo } from "react";
import KeyframeTile from "@/components/keyframe-tile";
import { useSpriteSheets } from "@/hooks/use-sprites";
import NextImage from "next/image";
import { ITEM_COLORS } from "../../constants";
import { EditorStarterItem } from "../../items/item-type";
import { SolidItem } from "../../items/solid/solid-item-type";
import { CaptionsItem } from "../../items/captions/captions-item-type";
import { ImageItem } from "../../items/image/image-item-type";
import { VideoItem } from "../../items/video/video-item-type";
import { useAssetFromItem, useFps } from "../../utils/use-context";
import { usePreferredLocalUrl } from "../../utils/find-asset-by-id";

export const SimplePreview = ({ children, style }: ComponentProps<"div">) => {
  return (
    <div
      className="flex h-full w-full flex-nowrap gap-1 p-1 text-xs text-white"
      style={{ background: "#FF9843", ...style }}
    >
      {children}
    </div>
  );
};

const Text = ({ children }: PropsWithChildren) => {
  return <span className="truncate">{children}</span>;
};

SimplePreview.Text = Text;

const CaptionsPreview: React.FC<{ item: CaptionsItem }> = ({ item }) => {
  const asset = useAssetFromItem(item);
  const { fps } = useFps();

  if (asset.type !== "caption") {
    throw new Error("Expected caption asset");
  }

  const previewText = useMemo(() => {
    const startTimeMs = item.captionStartInSeconds * 1000;
    const endTimeMs = startTimeMs + (item.durationInFrames / fps) * 1000;

    const visibleCaptions = asset.captions.filter((caption) => {
      return caption.startMs > startTimeMs && caption.endMs < endTimeMs;
    });

    if (visibleCaptions.length === 0) {
      return "";
    }

    return visibleCaptions
      .map((caption) => caption.text)
      .join(" ")
      .toLowerCase();
  }, [asset.captions, item.captionStartInSeconds, item.durationInFrames, fps]);

  return (
    <SimplePreview style={{ background: "#FF7F50" }}>
      <SimplePreview.Text>{previewText}</SimplePreview.Text>
    </SimplePreview>
  );
};

const TextItemPreview: React.FC<{
  text: string;
}> = ({ text }) => {
  return (
    <SimplePreview style={{ background: ITEM_COLORS.text }}>
      <SimplePreview.Text>{text}</SimplePreview.Text>
    </SimplePreview>
  );
};

const ImageItemPreview: React.FC<{ item: ImageItem }> = ({ item }) => {
  const asset = useAssetFromItem(item);

  if (asset.type !== "image") {
    throw new Error("Expected image asset");
  }

  const imageUrl = usePreferredLocalUrl(asset);
  const imageName = asset.filename?.trim() || "Image";

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{ background: ITEM_COLORS.image }}
    >
      <NextImage
        src={imageUrl}
        alt=""
        aria-hidden
        fill
        unoptimized
        className="h-full w-full object-cover opacity-45"
        sizes="240px"
      />
      <div className="absolute inset-0 bg-black/25" />
      <div className="absolute inset-y-0 left-0 right-0 flex items-center px-2">
        <span className="truncate text-[11px] font-medium text-white">
          {imageName}
        </span>
      </div>
    </div>
  );
};

const GifItemPreview: React.FC = () => {
  return (
    <SimplePreview style={{ background: ITEM_COLORS.gif }}></SimplePreview>
  );
};

const VideoItemPreview: React.FC<{ item: VideoItem }> = ({ item }) => {
  const asset = useAssetFromItem(item);
  const { fps } = useFps();
  const normalizedFps = fps === 0 ? 1 : fps;
  const trickplayUrl =
    asset && asset.type === "video" ? asset.trickplayUrl : null;
  const fallbackThumbnailUrl =
    asset && asset.type === "video" ? (asset.thumbnailUrl ?? null) : null;
  const { data: sheets } = useSpriteSheets(trickplayUrl || undefined);

  const previewTime = useMemo(() => {
    const halfDuration = item.durationInFrames / normalizedFps / 2;
    return item.videoStartFromInSeconds + halfDuration;
  }, [item.durationInFrames, item.videoStartFromInSeconds, normalizedFps]);

  const thumbnailAspectRatio = useMemo(() => {
    if (sheets && sheets.length > 0 && sheets[0].h !== 0) {
      return Math.max(sheets[0].w / sheets[0].h, 0.01);
    }
    return null;
  }, [sheets]);

  const aspectRatio = useMemo(() => {
    if (thumbnailAspectRatio) {
      return thumbnailAspectRatio;
    }
    if (asset && asset.type === "video" && asset.height !== 0) {
      return Math.max(asset.width / asset.height, 0.01);
    }
    return item.height === 0 ? 1 : Math.max(item.width / item.height, 0.01);
  }, [thumbnailAspectRatio, asset, item.height, item.width]);

  if (!trickplayUrl || !sheets) {
    if (fallbackThumbnailUrl) {
      return (
        <div className="relative h-full w-full overflow-hidden bg-black">
          <NextImage
            src={fallbackThumbnailUrl}
            alt=""
            aria-hidden
            fill
            unoptimized
            className="h-full w-full object-cover opacity-75"
            sizes="240px"
          />
          <div className="absolute inset-0 bg-black/20" />
        </div>
      );
    }
    return (
      <SimplePreview
        style={{ background: "var(--color-editor-starter-panel)" }}
      >
        <SimplePreview.Text>Video</SimplePreview.Text>
      </SimplePreview>
    );
  }

  return (
    <div className="flex h-full w-full items-center justify-center bg-black">
      <div
        className="inline-block h-full overflow-hidden rounded-sm"
        style={{
          aspectRatio,
          flex: "0 0 auto",
          width: "auto",
          maxWidth: "100%",
        }}
      >
        <KeyframeTile
          sheets={sheets}
          time={previewTime}
          className="h-full"
          style={{ height: "100%" }}
          preserveTileAspect
        />
      </div>
    </div>
  );
};

const AudioItemPreview: React.FC = () => {
  return (
    <SimplePreview
      style={{ background: "var(--color-editor-starter-panel)" }}
    ></SimplePreview>
  );
};

const SolidItemPreview: React.FC<{
  item: SolidItem;
}> = ({ item }) => {
  return (
    <SimplePreview style={{ background: ITEM_COLORS.solid }}>
      <div
        className={"mt-[1px] h-3 w-3 shrink-0 rounded-full"}
        style={{
          backgroundColor: item.color,
        }}
      ></div>
      <SimplePreview.Text>Solid</SimplePreview.Text>
    </SimplePreview>
  );
};

export const TimelineItemPreview: React.FC<{
  item: EditorStarterItem;
}> = ({ item }) => {
  if (item.type === "text") {
    return <TextItemPreview text={item.text} />;
  }

  if (item.type === "image") {
    return <ImageItemPreview item={item} />;
  }

  if (item.type === "video") {
    return <VideoItemPreview item={item} />;
  }

  if (item.type === "solid") {
    return <SolidItemPreview item={item} />;
  }

  if (item.type === "captions") {
    return <CaptionsPreview item={item} />;
  }

  if (item.type === "audio") {
    return <AudioItemPreview />;
  }

  if (item.type === "gif") {
    return <GifItemPreview />;
  }

  throw new Error(`Unknown item type: ${JSON.stringify(item satisfies never)}`);
};
