import React from "react";
import { isTimelineEmpty } from "../utils/is-timeline-empty";
import { useTracks } from "../utils/use-context";
import { TextButton } from "../action-row/text-button";

export const TriggerRenderButton: React.FC<{
  onTrigger: () => void;
  disabled?: boolean;
  label?: string;
}> = ({ onTrigger, disabled = false, label = "Render video" }) => {
  const { tracks } = useTracks();

  const isDisabled = disabled || isTimelineEmpty(tracks);

  return (
    <TextButton onClick={onTrigger} disabled={isDisabled}>
      <div>{label}</div>
    </TextButton>
  );
};
