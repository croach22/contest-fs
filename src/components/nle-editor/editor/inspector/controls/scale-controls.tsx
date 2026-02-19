import React, { memo, useCallback } from "react";
import { EditorStarterAsset } from "../../assets/assets";
import { getAssetFromItem } from "../../assets/utils";
import { EditorStarterItem } from "../../items/item-type";
import { Slider } from "../../slider";
import { changeItem } from "../../state/actions/change-item";
import { changeItems } from "../../state/actions/change-items";
import { calculateMediaDimensionsForCanvas } from "../../utils/dimension-utils";
import {
  useAllItems,
  useAssets,
  useDimensions,
  useWriteContext,
} from "../../utils/use-context";
import { InspectorSubLabel } from "../components/inspector-label";

const SCALE_MIN = 1;
const SCALE_MAX = 500;

type BaseSize = {
  width: number;
  height: number;
};

type ItemWithScaleBase = EditorStarterItem & {
  scaleBaseWidth: number;
  scaleBaseHeight: number;
};

const hasScaleBase = (item: EditorStarterItem): item is ItemWithScaleBase => {
  return (
    typeof item.scaleBaseWidth === "number" &&
    item.scaleBaseWidth > 0 &&
    typeof item.scaleBaseHeight === "number" &&
    item.scaleBaseHeight > 0
  );
};

const getDefaultBaseSize = ({
  item,
  assets,
  compositionWidth,
  compositionHeight,
}: {
  item: EditorStarterItem;
  assets: Record<string, EditorStarterAsset>;
  compositionWidth: number;
  compositionHeight: number;
}): BaseSize => {
  const asset = getAssetFromItem({
    item,
    assets,
  });

  if (
    !asset ||
    (asset.type !== "image" && asset.type !== "video" && asset.type !== "gif")
  ) {
    return {
      width: item.width,
      height: item.height,
    };
  }

  const fit = calculateMediaDimensionsForCanvas({
    mediaWidth: asset.width,
    mediaHeight: asset.height,
    containerWidth: compositionWidth,
    containerHeight: compositionHeight,
    dropPosition: null,
  });

  return {
    width: fit.width,
    height: fit.height,
  };
};

const getScaleBaseSize = ({
  item,
  assets,
  compositionWidth,
  compositionHeight,
}: {
  item: EditorStarterItem;
  assets: Record<string, EditorStarterAsset>;
  compositionWidth: number;
  compositionHeight: number;
}): BaseSize => {
  if (hasScaleBase(item)) {
    return {
      width: item.scaleBaseWidth,
      height: item.scaleBaseHeight,
    };
  }

  return getDefaultBaseSize({
    item,
    assets,
    compositionWidth,
    compositionHeight,
  });
};

const ScaleControlsUnmemoized: React.FC<{
  itemIds: string[];
  width: number;
  height: number;
}> = ({ itemIds, width, height }) => {
  const { setState } = useWriteContext();
  const { assets } = useAssets();
  const { compositionWidth, compositionHeight } = useDimensions();
  const { items } = useAllItems();

  const primaryItemId = itemIds[0];
  const primaryItem = items[primaryItemId] ?? null;
  const baseSize =
    primaryItem === null
      ? null
      : getScaleBaseSize({
          item: primaryItem,
          assets,
          compositionWidth,
          compositionHeight,
        });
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
            const base = getScaleBaseSize({
              item,
              assets: state.undoableState.assets,
              compositionWidth: state.undoableState.compositionWidth,
              compositionHeight: state.undoableState.compositionHeight,
            });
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
              scaleBaseWidth: base.width,
              scaleBaseHeight: base.height,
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
