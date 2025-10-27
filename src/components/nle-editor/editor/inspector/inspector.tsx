import React, { useContext, useMemo, useRef } from "react";
import { scrollbarStyle } from "../constants";
import { StateInitializedContext } from "../context-provider";
import { useSelectedItems } from "../utils/use-context";
import { CompositionInspector } from "./composition-inspector";
import { InspectorContent } from "./inspector-content";
import { useInspectorScrollRestoration } from "./scroll-restoration";
import { V2Tab } from "@/app/(authenticated)/projects/[projectId]/refinery-v2/top-panel-v2";
import { CaptionsInspector } from "./captions-inspector";

export const INSPECTOR_WIDTH = 350;

export const Inspector: React.FC<{
  active?: V2Tab;
}> = ({ active }) => {
  const { selectedItems } = useSelectedItems();
  const initialized = useContext(StateInitializedContext);

  const ref = useRef<HTMLDivElement>(null);

  useInspectorScrollRestoration(ref, selectedItems);

  const style: React.CSSProperties = useMemo(() => {
    return {
      ...scrollbarStyle,
      width: INSPECTOR_WIDTH,
    };
  }, []);

  return (
    <div
      className="border-l-editor-starter-border bg-editor-starter-panel w-[350px] overflow-y-auto border-l-[1px] text-white"
      style={style}
      ref={ref}
    >
      {active === "captions" ? (
        <CaptionsInspector itemId={selectedItems[0]} />
      ) : selectedItems.length > 1 ? null : selectedItems.length === 1 ? (
        <InspectorContent itemId={selectedItems[0]} />
      ) : initialized ? (
        <CompositionInspector />
      ) : null}
    </div>
  );
};
