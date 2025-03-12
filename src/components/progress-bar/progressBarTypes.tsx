import { ProgressBarTitleMsg } from "@/app/(authenticated)/projects/[projectId]/components/media-page/uploadTypes";



/**
 * title= 
 * This is the type for the progress bar component. 
 * @typedef {Object} ProgressBarProps
 * @property {string} title - The STAGE of the upload process.
 * @property {string} feedback - Alert or inform user.
 * @property {number} progress - The progress of the progress bar.
 * @property {string} estimatedTime - The estimated time of the progress bar.
 */
export interface ProgressBarProps {
    title?: ProgressBarTitleMsg | string;
    feedback?: string;
    progress?: number;
    estimatedTime?: string;
}

