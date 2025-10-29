import { memo, useCallback } from "react";
import { LineHeightIcon } from "../../icons/line-height";
import { editAndRelayoutText } from "../../state/actions/edit-and-relayout-text";
import { relayoutCaptions } from "../../state/actions/relayout-captions";
import { useMultiItemChange } from "../../utils/use-multi-item-change";
import { InspectorSubLabel } from "../components/inspector-label";
import { NumberControl, NumberControlUpdateHandler } from "./number-controls";

const LineHeightControlsUnmemoized: React.FC<{
  lineHeight: number;
  itemId?: string;
  itemIds?: string[];
}> = ({ lineHeight, itemId, itemIds }) => {
  const changeItems = useMultiItemChange(itemId, itemIds);

  const onLineHeightChange: NumberControlUpdateHandler = useCallback(
    ({ num }) => {
      // Ensure lineHeight is a valid positive number
      const validLineHeight = Math.max(0.1, Math.min(5, num));

      changeItems((i) => {
        if (i.type === "text") {
          return editAndRelayoutText(i, () => {
            if (i.lineHeight === validLineHeight) {
              return i;
            }

            return {
              ...i,
              lineHeight: validLineHeight,
            };
          });
        }

        if (i.type === "captions") {
          if (i.lineHeight === validLineHeight) {
            return i;
          }

          const newItem = {
            ...i,
            lineHeight: validLineHeight,
          };

          return relayoutCaptions(newItem);
        }

        throw new Error(
          "Line height can only be changed for text and captions items",
        );
      });
    },
    [changeItems],
  );

  return (
    <div className="flex-1">
      <InspectorSubLabel>Line Height</InspectorSubLabel>
      <NumberControl
        label={
          <div className="flex items-center gap-1">
            <LineHeightIcon className="size-3" />
          </div>
        }
        setValue={onLineHeightChange}
        value={lineHeight}
        min={0.5}
        max={5}
        step={0.1}
        accessibilityLabel="Line height"
      />
    </div>
  );
};

export const LineHeightControls = memo(LineHeightControlsUnmemoized);
