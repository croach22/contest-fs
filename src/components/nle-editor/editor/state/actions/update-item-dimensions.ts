import { EditorStarterItem } from "../../items/item-type";

export const updateItemWidth = ({
  item,
  width,
  stopTextEditing,
}: {
  item: EditorStarterItem;
  width: number;
  stopTextEditing: boolean;
}) => {
  const centerX = item.left + item.width / 2;
  const next: Partial<EditorStarterItem> = {};

  if (item.type === "video") {
    next.left = Math.round(centerX - width / 2);
  }

  return {
    ...item,
    width,
    ...next,
    ...(item.type === "text" && stopTextEditing ? { resizeOnEdit: false } : {}),
  } as EditorStarterItem;
};

export const updateItemHeight = ({
  item,
  height,
  stopTextEditing,
}: {
  item: EditorStarterItem;
  height: number;
  stopTextEditing: boolean;
}) => {
  const centerY = item.top + item.height / 2;
  const next: Partial<EditorStarterItem> = {};

  if (item.type === "video") {
    next.top = Math.round(centerY - height / 2);
  }

  return {
    ...item,
    height,
    ...next,
    ...(item.type === "text" && stopTextEditing ? { resizeOnEdit: false } : {}),
  } as EditorStarterItem;
};
