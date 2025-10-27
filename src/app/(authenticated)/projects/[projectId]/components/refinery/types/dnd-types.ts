import { SearchMode } from "@/types/search";

export const DRAG_TYPE_LIBRARY_ITEM = "DRAG_TYPE_LIBRARY_ITEM";
export const DRAG_TYPE_TIMELINE_CLIP = "DRAG_TYPE_TIMELINE_CLIP";
export const DRAG_TYPE_CLIP_SEARCH_CARD = "DRAG_TYPE_CLIP_SEARCH_CARD";

interface BaseDragItem {
  type: string;
}

export interface LibraryItemDragObject extends BaseDragItem {
  type: typeof DRAG_TYPE_LIBRARY_ITEM;
  assetId: number;
  durationSec: number;
}

export interface ClipSearchCardDragObject extends BaseDragItem {
  type: typeof DRAG_TYPE_CLIP_SEARCH_CARD;
  assetId: number;
  startTime: number;
  endTime: number;
  overview: string;
  searchMode: SearchMode;
}

export interface TimelineClipDragObject extends BaseDragItem {
  type: typeof DRAG_TYPE_TIMELINE_CLIP;
  clipId: number;
  index: number;
  durationSec: number;
}

export type TimelineDragObject =
  | LibraryItemDragObject
  | ClipSearchCardDragObject
  | TimelineClipDragObject;
