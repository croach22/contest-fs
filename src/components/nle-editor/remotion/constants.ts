export const COMP_NAME = 'Main';
export const SITE_NAME = 'remotion-editor-starter';
export const TIMEOUT_IN_SECONDS = 240;
export const MEM_SIZE_IN_MB = 3009;
export const DISK_SIZE_IN_MB = 10240;

export type VideoCodec = 'h264' | 'vp8';

export const getEditorExportFileName = (codec: VideoCodec) => {
	return `editor-export.${codec === 'h264' ? 'mp4' : 'webm'}`;
};
