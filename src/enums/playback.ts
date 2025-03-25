export enum PlaybackSource {
  TIMELINE = "TIMELINE",
  PREVIEW = "PREVIEW",
}

export type PlaybackState = {
  source: PlaybackSource;
  isPlaying: boolean;
};
