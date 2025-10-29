import { useCallback } from "react";
import { EditorStarterItem } from "../items/item-type";
import { changeItem } from "../state/actions/change-item";
import { changeItems } from "../state/actions/change-items";
import { useWriteContext } from "./use-context";

/**
 * Hook to handle updating single or multiple items
 * Automatically batches updates when multiple items are provided
 */
export const useMultiItemChange = (itemId?: string, itemIds?: string[]) => {
  const { setState } = useWriteContext();

  return useCallback(
    (updater: (item: EditorStarterItem) => EditorStarterItem) => {
      const ids = itemIds || (itemId ? [itemId] : []);

      setState({
        update: (state) => {
          if (ids.length === 1) {
            return changeItem(state, ids[0], updater);
          }
          return changeItems(state, ids, updater);
        },
        commitToUndoStack: true,
      });
    },
    [setState, itemIds, itemId],
  );
};
