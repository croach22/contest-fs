import { BaseItem, CanHaveRotation } from "../shared";
import { FontStyle, TextAlign, TextDirection } from "../text/text-item-type";

export type CaptionsItem = BaseItem &
  CanHaveRotation & {
    type: "captions";
    assetId: string;
    fontFamily: string;
    fontStyle: FontStyle;
    lineHeight: number;
    letterSpacing: number;
    fontSize: number;
    align: TextAlign;
    color: string;
    backgroundColor: string;
    backgroundOpacity: number;
    highlightColor: string;
    strokeWidth: number;
    strokeColor: string;
    shadowColor: string;
    shadowOpacity: number;
    shadowBlur: number;
    shadowOffsetX: number;
    shadowOffsetY: number;
    direction: TextDirection;
    pageDurationInMilliseconds: number;
    captionStartInSeconds: number;
    maxLines: number;
    fadeInDurationInSeconds: number;
    fadeOutDurationInSeconds: number;
  };
