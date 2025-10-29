import React, { memo } from "react";
import { RotateIcon } from "../../icons/rotate";
import { useMultiItemChange } from "../../utils/use-multi-item-change";
import { InspectorSubLabel } from "../components/inspector-label";
import { NumberControl, NumberControlUpdateHandler } from "./number-controls";

export const StrokeWidthControlsUnmemoized: React.FC<{
  strokeWidth: number;
  itemId?: string;
  itemIds?: string[];
}> = ({ strokeWidth, itemId, itemIds }) => {
  const changeItems = useMultiItemChange(itemId, itemIds);

  const onStrokeWidth: NumberControlUpdateHandler = React.useCallback(
    ({ num }) => {
      changeItems((i) => {
        if (i.type !== "text" && i.type !== "captions") {
          throw new Error("Item is not a text or caption");
        }
        return {
          ...i,
          strokeWidth: num,
        };
      });
    },
    [changeItems],
  );

  return (
    <div>
      <InspectorSubLabel>Width</InspectorSubLabel>
      <NumberControl
        accessibilityLabel="Stroke width"
        label={
          <div className="flex items-center gap-1">
            <RotateIcon className="size-3" />
          </div>
        }
        value={strokeWidth}
        setValue={onStrokeWidth}
        min={0}
        max={100}
        step={1}
      />
    </div>
  );
};

export const StrokeWidthControls = memo(StrokeWidthControlsUnmemoized);
