
// A "Clip" in our timeline references an Asset + a start/end trim
export interface Clip {
  id: string;       // unique ID for the clip in the timeline
  assetId: number;  // references one of the assets
  start: number;    // in seconds
  end: number;      // in seconds
}