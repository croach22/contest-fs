type DragPreviewMeta = {
  durationSec?: number;
};

let currentMeta: DragPreviewMeta | null = null;

export const setDragPreviewMeta = (meta: DragPreviewMeta) => {
  currentMeta = meta;
};

export const getDragPreviewMeta = (): DragPreviewMeta | null => currentMeta;

export const clearDragPreviewMeta = () => {
  currentMeta = null;
};
