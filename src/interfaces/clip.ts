export interface Clip {
  id: string;
  thumbnailUrl?: string;
  fileId: number;
  text: string;
  start: number;
  end: number;
  filename: string;
  externalId: string;
  confidence: string;
  score: number;
}