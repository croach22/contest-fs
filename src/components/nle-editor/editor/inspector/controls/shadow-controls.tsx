import React, { memo, useCallback } from "react";
import { Slider } from "../../slider";
import { useMultiItemChange } from "../../utils/use-multi-item-change";
import { ColorInspector } from "../color-inspector";
import { InspectorSubLabel } from "../components/inspector-label";
import { NumberControl, NumberControlUpdateHandler } from "./number-controls";

export const ShadowControlsUnmemoized: React.FC<{
  shadowColor: string;
  shadowOpacity: number;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
  itemId?: string;
  itemIds?: string[];
}> = ({
  shadowColor,
  shadowOpacity,
  shadowBlur,
  shadowOffsetX,
  shadowOffsetY,
  itemId,
  itemIds,
}) => {
  const changeItems = useMultiItemChange(itemId, itemIds);

  const handleOpacityChange = useCallback(
    (value: number) => {
      const newOpacity = value / 100;
      changeItems((i) => {
        if (i.type !== "text" && i.type !== "captions") {
          throw new Error("Item is not a text or caption");
        }
        if (i.shadowOpacity === newOpacity) {
          return i;
        }
        return {
          ...i,
          shadowOpacity: newOpacity,
        };
      });
    },
    [changeItems],
  );

  const onShadowOffsetX: NumberControlUpdateHandler = useCallback(
    ({ num }) => {
      changeItems((i) => {
        if (i.type !== "text" && i.type !== "captions") {
          throw new Error("Item is not a text or caption");
        }
        return {
          ...i,
          shadowOffsetX: num,
        };
      });
    },
    [changeItems],
  );

  const onShadowOffsetY: NumberControlUpdateHandler = useCallback(
    ({ num }) => {
      changeItems((i) => {
        if (i.type !== "text" && i.type !== "captions") {
          throw new Error("Item is not a text or caption");
        }
        return {
          ...i,
          shadowOffsetY: num,
        };
      });
    },
    [changeItems],
  );

  const onShadowBlur: NumberControlUpdateHandler = useCallback(
    ({ num }) => {
      changeItems((i) => {
        if (i.type !== "text" && i.type !== "captions") {
          throw new Error("Item is not a text or caption");
        }
        return {
          ...i,
          shadowBlur: num,
        };
      });
    },
    [changeItems],
  );

  const opacityPercent = Math.round(shadowOpacity * 100);

  return (
    <div>
      <div className="flex flex-row gap-2">
        <ColorInspector
          color={shadowColor}
          itemId={itemId}
          itemIds={itemIds}
          colorType="shadowColor"
          accessibilityLabel="Shadow color"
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
          title={`Shadow opacity: ${opacityPercent}%`}
        />
        <div className="min-w-[40px] text-right text-xs text-white/75">
          {opacityPercent}%
        </div>
      </div>
      <InspectorSubLabel>Offset</InspectorSubLabel>
      <div className="flex flex-row gap-2">
        <NumberControl
          accessibilityLabel="Shadow offset X"
          label={
            <div className="px-1 text-[10px] font-semibold text-white/75">
              X
            </div>
          }
          value={shadowOffsetX}
          setValue={onShadowOffsetX}
          min={-200}
          max={200}
          step={1}
        />
        <NumberControl
          accessibilityLabel="Shadow offset Y"
          label={
            <div className="px-1 text-[10px] font-semibold text-white/75">
              Y
            </div>
          }
          value={shadowOffsetY}
          setValue={onShadowOffsetY}
          min={-200}
          max={200}
          step={1}
        />
      </div>
      <InspectorSubLabel>Blur</InspectorSubLabel>
      <NumberControl
        accessibilityLabel="Shadow blur"
        label={
          <div className="px-1 text-[10px] font-semibold text-white/75">
            Blur
          </div>
        }
        value={shadowBlur}
        setValue={onShadowBlur}
        min={0}
        max={200}
        step={1}
      />
    </div>
  );
};

export const ShadowControls = memo(ShadowControlsUnmemoized);
