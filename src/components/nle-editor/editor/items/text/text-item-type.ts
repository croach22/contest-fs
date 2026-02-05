import { BaseItem, CanHaveRotation } from "../shared";

export type TextAlign = "left" | "center" | "right";
export type TextDirection = "ltr" | "rtl";

export type FontStyle = {
  variant: string;
  weight: string;
};

export type TextItem = BaseItem &
  CanHaveRotation & {
    type: "text";
    text: string;
    color: string;
    backgroundColor: string;
    backgroundOpacity: number;
    shadowColor: string;
    shadowOpacity: number;
    shadowBlur: number;
    shadowOffsetX: number;
    shadowOffsetY: number;
    align: TextAlign;
    fontFamily: string;
    fontStyle: FontStyle;
    fontSize: number;
    lineHeight: number;
    letterSpacing: number;
    resizeOnEdit: boolean;
    direction: TextDirection;
    strokeWidth: number;
    strokeColor: string;
    fadeInDurationInSeconds: number;
    fadeOutDurationInSeconds: number;
  };
