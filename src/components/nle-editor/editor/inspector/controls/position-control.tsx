import React, { memo } from "react";
import {
  setPositionLeft,
  setPositionTop,
} from "../../state/actions/set-position";
import { useMultiItemChange } from "../../utils/use-multi-item-change";
import { InspectorSubLabel } from "../components/inspector-label";
import { ControlsPadding } from "./controls-padding";
import { NumberControl, NumberControlUpdateHandler } from "./number-controls";

const PositionControlUnmemoized: React.FC<{
  left: number;
  top: number;
  itemId?: string;
  itemIds?: string[];
}> = ({ left, top, itemId, itemIds }) => {
  const changeItems = useMultiItemChange(itemId, itemIds);

  const onLeft: NumberControlUpdateHandler = React.useCallback(
    ({ num }) => {
      changeItems((i) => setPositionLeft({ item: i, left: num }));
    },
    [changeItems],
  );

  const onTop: NumberControlUpdateHandler = React.useCallback(
    ({ num }) => {
      changeItems((i) => setPositionTop({ item: i, top: num }));
    },
    [changeItems],
  );

  return (
    <div>
      <InspectorSubLabel>Position</InspectorSubLabel>
      <div className="flex gap-2">
        <div className="flex-1">
          <NumberControl
            label="X"
            setValue={onLeft}
            value={left}
            min={null}
            max={null}
            step={1}
            accessibilityLabel="X"
          />
        </div>
        <div className="flex-1">
          <NumberControl
            label="Y"
            setValue={onTop}
            value={top}
            min={null}
            max={null}
            step={1}
            accessibilityLabel="Y"
          />
        </div>
        <ControlsPadding />
      </div>
    </div>
  );
};

export const PositionControl = memo(PositionControlUnmemoized);
