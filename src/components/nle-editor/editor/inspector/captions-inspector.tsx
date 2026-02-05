import React from "react";
import {
  FEATURE_CAPTIONS_PAGE_DURATION_CONTROL,
  FEATURE_COLOR_CONTROL,
  FEATURE_DIMENSIONS_CONTROL,
  FEATURE_FONT_FAMILY_CONTROL,
  FEATURE_FONT_STYLE_CONTROL,
  FEATURE_OPACITY_CONTROL,
  FEATURE_POSITION_CONTROL,
  FEATURE_ROTATION_CONTROL,
  FEATURE_TEXT_ALIGNMENT_CONTROL,
  FEATURE_TEXT_BACKGROUND_CONTROL,
  FEATURE_TEXT_DIRECTION_CONTROL,
  FEATURE_TEXT_FONT_SIZE_CONTROL,
  FEATURE_TEXT_LETTER_SPACING_CONTROL,
  FEATURE_TEXT_LINE_HEIGHT_CONTROL,
  FEATURE_TEXT_MAX_LINES_CONTROL,
  FEATURE_TEXT_SHADOW_CONTROL,
  FEATURE_TEXT_STROKE_COLOR_CONTROL,
  FEATURE_TEXT_STROKE_WIDTH_CONTROL,
  FEATURE_TOKENS_CONTROL,
} from "../flags";
import { CaptionsItem } from "../items/captions/captions-item-type";
import { ColorInspector } from "./color-inspector";
import { InspectorLabel } from "./components/inspector-label";
import {
  InspectorDivider,
  InspectorSection,
} from "./components/inspector-section";
import { AlignmentControls } from "./controls/alignment-controls";
import { BackgroundControls } from "./controls/background-controls";
import { PageDurationControls } from "./controls/caption-controls/page-duration-controls";
import { TokensControls } from "./controls/caption-controls/tokens-controls";
import { FullTextEditor } from "./controls/caption-controls/full-text-editor";
import { DimensionsControls } from "./controls/dimensions-controls";
import { FontFamilyControl } from "./controls/font-family-controls/font-family-controls";
import { FontSizeControls } from "./controls/font-size-controls";
import { FontStyleControls } from "./controls/font-style-controls/font-style-controls";
import { LetterSpacingControls } from "./controls/letter-spacing-controls";
import { LineHeightControls } from "./controls/line-height-controls";
import { MaxLinesControls } from "./controls/max-lines-controls";
import { OpacityControls } from "./controls/opacity-controls";
import { PositionControl } from "./controls/position-control";
import { RotationControl } from "./controls/rotation-controls";
import { ShadowControls } from "./controls/shadow-controls";
import { StrokeWidthControls } from "./controls/stroke-width-controls";
import { TextAlignmentControls } from "./controls/text-alignment-controls";
import { TextDirectionControls } from "./controls/text-direction-controls";

const CaptionsInspectorUnmemoized: React.FC<{
  displayItem: CaptionsItem;
  items: CaptionsItem[];
}> = ({ displayItem, items }) => {
  const itemIds = items.map((i) => i.id);
  return (
    <div>
      <InspectorSection>
        <InspectorLabel>Full Text</InspectorLabel>
        <FullTextEditor item={displayItem} />
      </InspectorSection>
      <InspectorDivider />
      <InspectorSection>
        <InspectorLabel>Layout</InspectorLabel>
        <AlignmentControls itemIds={itemIds} />
        {FEATURE_POSITION_CONTROL && (
          <PositionControl
            left={displayItem.left}
            top={displayItem.top}
            itemIds={itemIds}
          />
        )}
        {FEATURE_DIMENSIONS_CONTROL && (
          <DimensionsControls
            itemIds={itemIds}
            height={displayItem.height}
            width={displayItem.width}
          />
        )}
        {FEATURE_ROTATION_CONTROL && (
          <RotationControl rotation={displayItem.rotation} itemIds={itemIds} />
        )}
      </InspectorSection>
      <InspectorDivider />
      <InspectorSection>
        <InspectorLabel>Typography</InspectorLabel>
        {FEATURE_FONT_FAMILY_CONTROL && (
          <FontFamilyControl
            fontFamily={displayItem.fontFamily}
            itemId={displayItem.id}
            itemIds={itemIds}
          />
        )}
        {FEATURE_FONT_STYLE_CONTROL && (
          <FontStyleControls
            fontFamily={displayItem.fontFamily}
            fontStyle={displayItem.fontStyle}
            itemId={displayItem.id}
            itemIds={itemIds}
          />
        )}
        {FEATURE_TEXT_FONT_SIZE_CONTROL && (
          <FontSizeControls
            fontSize={displayItem.fontSize}
            itemIds={itemIds}
            itemType="captions"
          />
        )}

        <div className="flex flex-row gap-2">
          {FEATURE_TEXT_LINE_HEIGHT_CONTROL && (
            <LineHeightControls
              lineHeight={displayItem.lineHeight}
              itemIds={itemIds}
            />
          )}
          {FEATURE_TEXT_LETTER_SPACING_CONTROL && (
            <LetterSpacingControls
              letterSpacing={displayItem.letterSpacing}
              itemIds={itemIds}
            />
          )}
        </div>
        <div className="flex flex-row gap-2">
          {FEATURE_TEXT_ALIGNMENT_CONTROL && (
            <TextAlignmentControls
              align={displayItem.align}
              itemIds={itemIds}
            />
          )}
          {FEATURE_TEXT_DIRECTION_CONTROL && (
            <TextDirectionControls
              direction={displayItem.direction}
              itemIds={itemIds}
            />
          )}
        </div>
      </InspectorSection>
      <InspectorDivider />
      {FEATURE_OPACITY_CONTROL && (
        <InspectorSection>
          <InspectorLabel>Fill</InspectorLabel>
          {FEATURE_OPACITY_CONTROL && (
            <OpacityControls opacity={displayItem.opacity} itemIds={itemIds} />
          )}
          <div className="flex flex-row gap-2">
            {FEATURE_COLOR_CONTROL && (
              <ColorInspector
                color={displayItem.color}
                itemIds={itemIds}
                colorType="color"
                accessibilityLabel="Fill color"
              />
            )}
            {FEATURE_COLOR_CONTROL && (
              <ColorInspector
                color={displayItem.highlightColor}
                itemIds={itemIds}
                colorType="highlightColor"
                accessibilityLabel="Highlight color"
              />
            )}
          </div>
        </InspectorSection>
      )}
      <InspectorDivider />
      <InspectorSection>
        <InspectorLabel>Stroke</InspectorLabel>
        {FEATURE_TEXT_STROKE_WIDTH_CONTROL && (
          <StrokeWidthControls
            strokeWidth={displayItem.strokeWidth}
            itemIds={itemIds}
          />
        )}
        {FEATURE_TEXT_STROKE_COLOR_CONTROL && (
          <ColorInspector
            color={displayItem.strokeColor}
            itemIds={itemIds}
            colorType="strokeColor"
            accessibilityLabel="Stroke color"
          />
        )}
      </InspectorSection>
      <InspectorDivider />
      {FEATURE_TEXT_BACKGROUND_CONTROL && (
        <InspectorSection>
          <InspectorLabel>Background</InspectorLabel>
          <BackgroundControls
            backgroundColor={displayItem.backgroundColor ?? "#000000"}
            backgroundOpacity={displayItem.backgroundOpacity ?? 0}
            itemIds={itemIds}
          />
        </InspectorSection>
      )}
      {FEATURE_TEXT_BACKGROUND_CONTROL && FEATURE_TEXT_SHADOW_CONTROL && (
        <InspectorDivider />
      )}
      {FEATURE_TEXT_SHADOW_CONTROL && (
        <InspectorSection>
          <InspectorLabel>Shadow</InspectorLabel>
          <ShadowControls
            shadowColor={displayItem.shadowColor ?? "#000000"}
            shadowOpacity={displayItem.shadowOpacity ?? 0}
            shadowBlur={displayItem.shadowBlur ?? 0}
            shadowOffsetX={displayItem.shadowOffsetX ?? 0}
            shadowOffsetY={displayItem.shadowOffsetY ?? 0}
            itemIds={itemIds}
          />
        </InspectorSection>
      )}
      {(FEATURE_TEXT_BACKGROUND_CONTROL || FEATURE_TEXT_SHADOW_CONTROL) && (
        <InspectorDivider />
      )}
      <InspectorSection>
        <InspectorLabel>Captions</InspectorLabel>
        {FEATURE_CAPTIONS_PAGE_DURATION_CONTROL && (
          <PageDurationControls
            pageDurationInMilliseconds={displayItem.pageDurationInMilliseconds}
            itemIds={itemIds}
          />
        )}
        {FEATURE_TEXT_MAX_LINES_CONTROL && (
          <MaxLinesControls maxLines={displayItem.maxLines} itemIds={itemIds} />
        )}
      </InspectorSection>
      <InspectorDivider />
      {FEATURE_TOKENS_CONTROL && <TokensControls item={displayItem} />}
    </div>
  );
};

export const CaptionsInspector = React.memo(CaptionsInspectorUnmemoized);
