export const COMP_NAME = "Main";
export const SITE_NAME = "clik-remotion";
export const TIMEOUT_IN_SECONDS = 240;
export const MEM_SIZE_IN_MB = 7168;
export const DISK_SIZE_IN_MB = 10240;

export type VideoCodec = "h264" | "vp8";

export const getEditorExportFileName = (
  codec: VideoCodec,
  projectName?: string,
) => {
  const sanitizedName = projectName
    ? projectName
        .replace(/[^a-z0-9]/gi, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "")
        .toLowerCase() || "editor-export"
    : "editor-export";
  const extension = codec === "h264" ? "mp4" : "webm";
  return `${sanitizedName}.${extension}`;
};
