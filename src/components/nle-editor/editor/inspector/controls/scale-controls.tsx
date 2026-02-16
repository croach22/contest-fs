import React, { memo, useCallback, useEffect } from "react";
import { EditorStarterItem } from "../../items/item-type";
import { Slider } from "../../slider";
import { changeItem } from "../../state/actions/change-item";
import { changeItems } from "../../state/actions/change-items";
import { useAllItems, useWriteContext } from "../../utils/use-context";
import { InspectorSubLabel } from "../components/inspector-label";

const SCALE_MIN = 1;
const SCALE_MAX = 500;

type BaseSize = {
  width: number;
  height: number;
};

const sessionBaseSizes: Record<string, BaseSize> = {};

const ScaleControlsUnmemoized: React.FC<{
  itemIds: string[];
  width: number;
  height: number;
}> = ({ itemIds, width, height }) => {
  const { setState } = useWriteContext();
  const { items } = useAllItems();

  useEffect(() => {
    for (const id of Object.keys(sessionBaseSizes)) {
      if (!items[id]) {
        delete sessionBaseSizes[id];
      }
    }

    for (const id of itemIds) {
      const item = items[id];
      if (item && !sessionBaseSizes[id]) {
        sessionBaseSizes[id] = { width: item.width, height: item.height };
      }
    }
  }, [itemIds, items]);

  const primaryItemId = itemIds[0];
  const baseSize = sessionBaseSizes[primaryItemId];
  const rawScalePercent =
    baseSize?.width && baseSize.height
      ? Math.round(
          ((width / baseSize.width + height / baseSize.height) / 2) * 100,
        )
      : 100;
  const scalePercent = Math.max(
    SCALE_MIN,
    Math.min(SCALE_MAX, rawScalePercent),
  );

  const handleScaleChange = useCallback(
    (value: number, commitToUndoStack: boolean) => {
      const scale = value / 100;

      setState({
        update: (state) => {
          const updateItem = (item: EditorStarterItem) => {
            const base = sessionBaseSizes[item.id] ?? {
              width: item.width,
              height: item.height,
            };
            const nextWidth = Math.max(1, Math.round(base.width * scale));
            const nextHeight = Math.max(1, Math.round(base.height * scale));

            if (nextWidth === item.width && nextHeight === item.height) {
              return item;
            }

            const centerX = item.left + item.width / 2;
            const centerY = item.top + item.height / 2;
            const nextLeft = Math.round(centerX - nextWidth / 2);
            const nextTop = Math.round(centerY - nextHeight / 2);

            return {
              ...item,
              width: nextWidth,
              height: nextHeight,
              left: nextLeft,
              top: nextTop,
              ...(item.type === "text" ? { resizeOnEdit: false } : {}),
            };
          };

          return itemIds.length === 1
            ? changeItem(state, itemIds[0], updateItem)
            : changeItems(state, itemIds, updateItem);
        },
        commitToUndoStack,
      });
    },
    [itemIds, setState],
  );

  return (
    <div>
      <InspectorSubLabel>Scale</InspectorSubLabel>
      <div className="flex w-full items-center gap-3">
        <Slider
          value={scalePercent}
          onValueChange={handleScaleChange}
          min={SCALE_MIN}
          max={SCALE_MAX}
          step={1}
          className="flex-1"
          title={`Scale: ${scalePercent}%`}
        />
        <div className="min-w-[50px] text-right text-xs text-white/75">
          {scalePercent}%
        </div>
      </div>
    </div>
  );
};

export const ScaleControls = memo(ScaleControlsUnmemoized);
