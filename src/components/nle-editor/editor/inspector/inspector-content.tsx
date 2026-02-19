import { useAllItems, useItem, useSelectedItems } from "../utils/use-context";
import { AudioInspector } from "./audio-inspector";
import { CaptionsInspector } from "./captions-inspector";
import { GifInspector } from "./gif-inspector";
import { ImgInspector } from "./img-inspector";
import { SolidInspector } from "./solid-inspector";
import { TextInspector } from "./text-inspector";
import { VideoInspector } from "./video-inspector";

export const InspectorContent: React.FC<{
  itemId: string;
}> = ({ itemId }) => {
  const item = useItem(itemId);
  const items = useAllItems();
  const { selectedItems } = useSelectedItems();
  const selectedItemIds = selectedItems.length ? selectedItems : [itemId];

  if (item.type === "image") {
    const selectedImageItemIds = selectedItemIds.filter(
      (selectedId) => items.items[selectedId]?.type === "image",
    );
    return <ImgInspector item={item} selectedItemIds={selectedImageItemIds} />;
  }

  if (item.type === "captions") {
    const captionsItems = Object.values(items.items).filter(
      (i) => i.type === "captions",
    );
    return <CaptionsInspector displayItem={item} items={captionsItems} />;
  }

  if (item.type === "video") {
    const selectedVideoItemIds = selectedItemIds.filter(
      (selectedId) => items.items[selectedId]?.type === "video",
    );
    return (
      <VideoInspector item={item} selectedItemIds={selectedVideoItemIds} />
    );
  }

  if (item.type === "audio") {
    const selectedAudioItemIds = selectedItemIds.filter(
      (selectedId) => items.items[selectedId]?.type === "audio",
    );
    return (
      <AudioInspector item={item} selectedItemIds={selectedAudioItemIds} />
    );
  }

  if (item.type === "text") {
    return <TextInspector item={item} />;
  }

  if (item.type === "solid") {
    const selectedSolidItemIds = selectedItemIds.filter(
      (selectedId) => items.items[selectedId]?.type === "solid",
    );
    return (
      <SolidInspector item={item} selectedItemIds={selectedSolidItemIds} />
    );
  }

  if (item.type === "gif") {
    const selectedGifItemIds = selectedItemIds.filter(
      (selectedId) => items.items[selectedId]?.type === "gif",
    );
    return <GifInspector item={item} selectedItemIds={selectedGifItemIds} />;
  }

  throw new Error(`Unknown item type: ${JSON.stringify(item satisfies never)}`);
};
