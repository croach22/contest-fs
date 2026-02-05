import { memo, useCallback } from "react";
import { CaptionsItem } from "../items/captions/captions-item-type";
import { SolidItem } from "../items/solid/solid-item-type";
import { TextItem } from "../items/text/text-item-type";
import { useMultiItemChange } from "../utils/use-multi-item-change";
import { InspectorSubLabel } from "./components/inspector-label";

const ColorInspectorUnmemoized: React.FC<{
  color: string;
  itemId?: string;
  itemIds?: string[];
  colorType:
    | "color"
    | "highlightColor"
    | "strokeColor"
    | "backgroundColor"
    | "shadowColor";
  accessibilityLabel: string;
}> = ({ color, itemId, itemIds, colorType, accessibilityLabel }) => {
  const changeItems = useMultiItemChange(itemId, itemIds);

  const onColorChange = useCallback(
    (evt: React.ChangeEvent<HTMLInputElement>) => {
      changeItems((i) => {
        if (colorType === "highlightColor") {
          if (i.type !== "captions") {
            throw new Error("Item is not a captions");
          }
          return {
            ...(i as CaptionsItem),
            highlightColor: evt.target.value,
          };
        }

        if (colorType === "strokeColor") {
          if (i.type !== "text" && i.type !== "captions") {
            throw new Error("Item is not a text or caption");
          }
          return {
            ...(i as TextItem | CaptionsItem),
            strokeColor: evt.target.value,
          };
        }

        if (colorType === "backgroundColor") {
          if (i.type !== "text" && i.type !== "captions") {
            throw new Error("Item is not a text or caption");
          }
          return {
            ...(i as TextItem | CaptionsItem),
            backgroundColor: evt.target.value,
          };
        }

        if (colorType === "shadowColor") {
          if (i.type !== "text" && i.type !== "captions") {
            throw new Error("Item is not a text or caption");
          }
          return {
            ...(i as TextItem | CaptionsItem),
            shadowColor: evt.target.value,
          };
        }

        if (i.type === "text" || i.type === "solid" || i.type === "captions") {
          return {
            ...(i as TextItem | SolidItem | CaptionsItem),
            color: evt.target.value,
          };
        }
        throw new Error("Invalid item type: " + JSON.stringify(i));
      });
    },
    [changeItems, colorType],
  );

  return (
    <div className="w-full">
      <InspectorSubLabel>
        {colorType === "highlightColor"
          ? "Highlight color"
          : colorType === "backgroundColor"
            ? "Background color"
            : colorType === "shadowColor"
              ? "Shadow color"
              : "Color"}
      </InspectorSubLabel>
      <input
        type="color"
        value={color}
        onChange={onColorChange}
        className="editor-starter-focus-ring"
        aria-label={accessibilityLabel}
      />
    </div>
  );
};

export const ColorInspector = memo(ColorInspectorUnmemoized);
