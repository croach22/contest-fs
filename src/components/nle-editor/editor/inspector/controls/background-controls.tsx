import React, { memo, useCallback } from "react";
import { Slider } from "../../slider";
import { useMultiItemChange } from "../../utils/use-multi-item-change";
import { ColorInspector } from "../color-inspector";
import { InspectorSubLabel } from "../components/inspector-label";

export const BackgroundControlsUnmemoized: React.FC<{
  backgroundColor: string;
  backgroundOpacity: number;
  itemId?: string;
  itemIds?: string[];
}> = ({ backgroundColor, backgroundOpacity, itemId, itemIds }) => {
  const changeItems = useMultiItemChange(itemId, itemIds);

  const handleOpacityChange = useCallback(
    (value: number) => {
      const newOpacity = value / 100;
      changeItems((i) => {
        if (i.type !== "text" && i.type !== "captions") {
          throw new Error("Item is not a text or caption");
        }
        if (i.backgroundOpacity === newOpacity) {
          return i;
        }
        return {
          ...i,
          backgroundOpacity: newOpacity,
        };
      });
    },
    [changeItems],
  );

  const opacityPercent = Math.round(backgroundOpacity * 100);

  return (
    <div>
      <div className="flex flex-row gap-2">
        <ColorInspector
          color={backgroundColor}
          itemId={itemId}
          itemIds={itemIds}
          colorType="backgroundColor"
          accessibilityLabel="Background color"
        />
      </div>
      <InspectorSubLabel>Opacity</InspectorSubLabel>
      <div className="flex w-full items-center gap-3">
        <Slider
          value={opacityPercent}
          onValueChange={(value) => handleOpacityChange(value)}
          min={0}
          max={100}
          step={1}
          className="flex-1"
          title={`Background opacity: ${opacityPercent}%`}
        />
        <div className="min-w-[40px] text-right text-xs text-white/75">
          {opacityPercent}%
        </div>
      </div>
    </div>
  );
};

export const BackgroundControls = memo(BackgroundControlsUnmemoized);
