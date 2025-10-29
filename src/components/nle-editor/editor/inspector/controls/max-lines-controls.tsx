import { memo, useCallback } from "react";
import { relayoutCaptions } from "../../state/actions/relayout-captions";
import { useMultiItemChange } from "../../utils/use-multi-item-change";
import { InspectorSubLabel } from "../components/inspector-label";
import { NumberControl, NumberControlUpdateHandler } from "./number-controls";

const MaxLinesControlsUnmemoized: React.FC<{
  maxLines: number;
  itemId?: string;
  itemIds?: string[];
}> = ({ maxLines, itemId, itemIds }) => {
  const changeItems = useMultiItemChange(itemId, itemIds);

  const onMaxLinesChange: NumberControlUpdateHandler = useCallback(
    ({ num }) => {
      // Ensure maxLines is a valid positive integer
      const validMaxLines = Math.max(1, Math.min(10, Math.round(num)));

      changeItems((i) => {
        if (i.type === "captions") {
          if (i.maxLines === validMaxLines) {
            return i;
          }

          const newItem = {
            ...i,
            maxLines: validMaxLines,
          };

          return relayoutCaptions(newItem);
        }

        throw new Error("Max lines can only be changed for captions items");
      });
    },
    [changeItems],
  );

  return (
    <div className="flex-1">
      <InspectorSubLabel>Max Lines</InspectorSubLabel>
      <NumberControl
        label={
          <div className="flex items-center gap-1">
            <span className="text-xs">#</span>
          </div>
        }
        setValue={onMaxLinesChange}
        value={maxLines}
        min={1}
        max={10}
        step={1}
        accessibilityLabel="Max lines"
      />
    </div>
  );
};

export const MaxLinesControls = memo(MaxLinesControlsUnmemoized);
