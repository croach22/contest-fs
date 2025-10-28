import { EditorStarterItem } from "../../items/item-type";
import { EditorState } from "../types";

export const changeItems = (
  state: EditorState,
  itemIds: string[],
  updater: (item: EditorStarterItem) => EditorStarterItem,
): EditorState => {
  let updated = false;
  const updatedItems: Record<string, EditorStarterItem> = {};

  // Update all items in one pass
  for (const itemId of itemIds) {
    const existingItem = state.undoableState.items[itemId];
    if (!existingItem) continue;

    const updatedItem = updater(existingItem);
    if (updatedItem !== existingItem) {
      updated = true;
      updatedItems[itemId] = updatedItem;
    }
  }

  // Only create new state if something actually changed
  if (updated) {
    return {
      ...state,
      undoableState: {
        ...state.undoableState,
        items: {
          ...state.undoableState.items,
          ...updatedItems,
        },
      },
    };
  }

  return state;
};
