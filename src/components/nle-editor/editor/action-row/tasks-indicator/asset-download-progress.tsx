import { AssetDownloadTask } from "../../caching/download-tasks";
import { DownloadIcon } from "../../icons/download-state";
import { DownloadInProgress } from "../../rendering/download-in-progress";
import { IconContainer } from "./icon-container";
import { TaskContainer } from "./task-container";
import { TaskDescription } from "./task-description";
import { TaskSubtitle } from "./task-subtitle";
import { TaskTitle } from "./task-title";

export const AssetDownloadProgress: React.FC<{
  assetDownloadTask: AssetDownloadTask;
}> = ({ assetDownloadTask }) => {
  const overallProgress =
    1 - assetDownloadTask.bytesRemaining / assetDownloadTask.totalSize;

  return (
    <TaskContainer>
      <IconContainer>
        <DownloadIcon />
      </IconContainer>
      <TaskDescription isError={false}>
        <TaskTitle>Downloading assets</TaskTitle>
        <TaskSubtitle>
          <DownloadInProgress overallProgress={overallProgress} />
        </TaskSubtitle>
      </TaskDescription>
    </TaskContainer>
  );
};
