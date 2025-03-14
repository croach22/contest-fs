/**
 * title=
 * This is the type for the progress bar component.
 * @typedef {Object} ProgressBarProps
 * @property {string} title - The STAGE of the upload process.
 * @property {string} feedback - Alert or notify user with a message.
 * @property {number} progress - The progress of the progress bar.
 * @property {string} estimatedTime - The estimated time of the progress bar.
 */
export interface ProgressBarProps {
  title?: string;
  feedback?: string;
  progress?: number;
  estimatedTime?: string;
}
