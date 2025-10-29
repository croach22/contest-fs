import React, { memo } from "react";
import { IconButton } from "../../icon-button";
import { AlignBottom } from "../../icons/align-bottom";
import { AlignCenterHorizontal } from "../../icons/align-center-horizontal";
import { AlignCenterVertical } from "../../icons/align-center-vertical";
import { AlignLeft } from "../../icons/align-left";
import { AlignRight } from "../../icons/align-right";
import { AlignTop } from "../../icons/align-top";
import { EditorStarterItem } from "../../items/item-type";
import { BaseItem } from "../../items/shared";
import { useMultiItemChange } from "../../utils/use-multi-item-change";
import { useCurrentStateAsRef } from "../../utils/use-context";
import { InspectorSubLabel } from "../components/inspector-label";
import { ControlsPadding } from "./controls-padding";

const AlignmentControlsUnmemoized: React.FC<{
  itemId?: string;
  itemIds?: string[];
}> = ({ itemId, itemIds }) => {
  const changeItems = useMultiItemChange(itemId, itemIds);
  const stateRef = useCurrentStateAsRef();

  const onLeft = React.useCallback(() => {
    changeItems((i) => {
      const updatedItem: BaseItem = {
        ...(i as BaseItem),
        left: 0,
      };
      return updatedItem as EditorStarterItem;
    });
  }, [changeItems]);

  const onTop = React.useCallback(() => {
    changeItems((i) => {
      const updatedItem: BaseItem = {
        ...(i as BaseItem),
        top: 0,
      };
      return updatedItem as EditorStarterItem;
    });
  }, [changeItems]);

  const onHorizontalCenter = React.useCallback(() => {
    changeItems((i) => {
      const updatedItem: BaseItem = {
        ...(i as BaseItem),
        left: Math.round(
          (stateRef.current!.undoableState.compositionWidth - i.width) / 2,
        ),
      };
      return updatedItem as EditorStarterItem;
    });
  }, [changeItems, stateRef]);

  const onRight = React.useCallback(() => {
    changeItems((i) => {
      const updatedItem: BaseItem = {
        ...(i as BaseItem),
        left: stateRef.current!.undoableState.compositionWidth - i.width,
      };
      return updatedItem as EditorStarterItem;
    });
  }, [changeItems, stateRef]);

  const onBottom = React.useCallback(() => {
    changeItems((i) => {
      const updatedItem: BaseItem = {
        ...(i as BaseItem),
        top: stateRef.current!.undoableState.compositionHeight - i.height,
      };
      return updatedItem as EditorStarterItem;
    });
  }, [changeItems, stateRef]);

  const onVerticalCenter = React.useCallback(() => {
    changeItems((i) => {
      const updatedItem: BaseItem = {
        ...(i as BaseItem),
        top: Math.round(
          (stateRef.current!.undoableState.compositionHeight - i.height) / 2,
        ),
      };
      return updatedItem as EditorStarterItem;
    });
  }, [changeItems, stateRef]);

  return (
    <div>
      <InspectorSubLabel>Alignment</InspectorSubLabel>
      <div className="flex flex-row gap-2">
        <div className="editor-starter-field flex flex-1 flex-row hover:border-transparent">
          <IconButton
            className="flex flex-1 items-center justify-center"
            onClick={onLeft}
            aria-label="Align Left"
          >
            <AlignLeft height={20} width={20}></AlignLeft>
          </IconButton>
          <IconButton
            className="flex flex-1 items-center justify-center"
            onClick={onHorizontalCenter}
            aria-label="Align Center"
          >
            <AlignCenterHorizontal
              height={20}
              width={20}
            ></AlignCenterHorizontal>
          </IconButton>
          <IconButton
            className="flex flex-1 items-center justify-center"
            onClick={onRight}
            aria-label="Align Right"
          >
            <AlignRight height={20} width={20}></AlignRight>
          </IconButton>
        </div>
        <div className="editor-starter-field flex flex-1 flex-row hover:border-transparent">
          <IconButton
            className="flex flex-1 items-center justify-center"
            onClick={onTop}
            aria-label="Align Top"
          >
            <AlignTop height={20} width={20}></AlignTop>
          </IconButton>
          <IconButton
            className="flex flex-1 items-center justify-center"
            onClick={onVerticalCenter}
            aria-label="Align Center Vertically"
          >
            <AlignCenterVertical height={20} width={20}></AlignCenterVertical>
          </IconButton>
          <IconButton
            className="flex flex-1 items-center justify-center"
            onClick={onBottom}
            aria-label="Align Bottom"
          >
            <AlignBottom height={20} width={20}></AlignBottom>
          </IconButton>
        </div>
        <ControlsPadding />
      </div>
    </div>
  );
};

export const AlignmentControls = memo(AlignmentControlsUnmemoized);
