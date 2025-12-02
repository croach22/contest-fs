import React, { useContext, useMemo, useRef } from "react";
import { X } from "lucide-react";
import { scrollbarStyle } from "../constants";
import { StateInitializedContext } from "../context-provider";
import { useSelectedItems } from "../utils/use-context";
import { CompositionInspector } from "./composition-inspector";
import { InspectorContent } from "./inspector-content";
import { useInspectorScrollRestoration } from "./scroll-restoration";

export const INSPECTOR_WIDTH = 350;

export const Inspector: React.FC<{
  onClose?: () => void;
  width?: number;
}> = ({ onClose, width }) => {
  const { selectedItems } = useSelectedItems();
  const initialized = useContext(StateInitializedContext);

  const ref = useRef<HTMLDivElement>(null);

  useInspectorScrollRestoration(ref, selectedItems);

  const style: React.CSSProperties = useMemo(() => {
    return {
      ...scrollbarStyle,
      width: width ?? INSPECTOR_WIDTH,
    };
  }, [width]);

  return (
    <div
      className="border-l-editor-starter-border bg-editor-starter-panel w-[350px] overflow-y-auto border-l-[1px] text-white flex flex-col"
      style={style}
      ref={ref}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-neutral-800 bg-editor-starter-panel px-3 py-2">
        <span className="text-sm font-medium text-neutral-200">Inspector</span>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="text-neutral-300 hover:text-white transition-colors"
            aria-label="Close inspector"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>
      <div className="flex-1">
        {selectedItems.length >= 1 ? (
          <InspectorContent itemId={selectedItems[0]} />
        ) : initialized ? (
          <CompositionInspector />
        ) : null}
      </div>
    </div>
  );
};
