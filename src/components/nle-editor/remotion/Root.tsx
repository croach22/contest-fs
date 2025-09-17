import React from "react";
import { Composition } from "remotion";
import {
  DEFAULT_COMPOSITION_HEIGHT,
  DEFAULT_COMPOSITION_WIDTH,
  DEFAULT_FPS,
} from "../editor/constants";
import { getCompositionDuration } from "../editor/utils/get-composition-duration";
import { COMP_NAME } from "./constants";
import { CompositionWithContexts } from "./main";

export const Root: React.FC = () => {
  return (
    <Composition
      id={COMP_NAME}
      component={CompositionWithContexts}
      calculateMetadata={({ props }) => {
        return {
          width: props.compositionWidth,
          height: props.compositionHeight,
          durationInFrames: getCompositionDuration(Object.values(props.items)),
          fps: DEFAULT_FPS,
        };
      }}
      defaultProps={{
        tracks: [],
        assets: {},
        items: {},
        compositionWidth: DEFAULT_COMPOSITION_WIDTH,
        compositionHeight: DEFAULT_COMPOSITION_HEIGHT,
        fontInfos: {},
      }}
    />
  );
};
