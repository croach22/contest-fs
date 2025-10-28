import { useCallback, useState } from "react";
import { CaptioningTask } from "../../captioning/caption-state";
import { IconButton } from "../../icon-button";
import { CheckIcon } from "../../icons/check";
import { WaveformIcon } from "../../icons/waveform";
import { deleteCaptioningTask } from "../../state/actions/set-caption-state";
import { useWriteContext } from "../../utils/use-context";
import { CaptionProgressBottomLine } from "./caption-progress-bottom-line";
import { IconContainer } from "./icon-container";
import { TaskContainer } from "./task-container";
import { TaskDescription } from "./task-description";
import { TaskSubtitle } from "./task-subtitle";
import { TaskTitle } from "./task-title";
import { taskIndicatorRef } from "./tasks-indicator";

export const CaptionProgress: React.FC<{
  captionTask: CaptioningTask;
}> = ({ captionTask }) => {
  const { setState } = useWriteContext();

  const title = "Captioning Full Video";

  const onClick = useCallback(() => {
    if (captionTask.status.type === "done") {
      taskIndicatorRef.current?.close();
    }
  }, [captionTask.status.type]);

  const onDismiss = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      e.preventDefault();

      setState({
        commitToUndoStack: false,
        update: (prevState) => {
          return deleteCaptioningTask({
            state: prevState,
            taskId: captionTask.id,
          });
        },
      });
    },
    [captionTask, setState],
  );

  const [hovered, setHovered] = useState(false);

  const onMouseEnter = useCallback(() => {
    setHovered(true);
  }, []);

  const onMouseLeave = useCallback(() => {
    setHovered(false);
  }, []);

  return (
    <TaskContainer
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <IconContainer>
        <WaveformIcon />
      </IconContainer>
      <TaskDescription isError={captionTask.status.type === "error"}>
        <TaskTitle>{title}</TaskTitle>
        <TaskSubtitle>
          <CaptionProgressBottomLine captionTask={captionTask} />
        </TaskSubtitle>
      </TaskDescription>
      {hovered &&
      (captionTask.status.type === "done" ||
        captionTask.status.type === "error") ? (
        <>
          <IconButton onClick={onDismiss} aria-label="Dismiss">
            <CheckIcon />
          </IconButton>
        </>
      ) : null}
    </TaskContainer>
  );
};
