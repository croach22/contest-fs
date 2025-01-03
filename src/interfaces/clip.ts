import { Confidence } from '@/enums/confidence';

export interface Clip {
  id: string;
  thumbnailUrl?: string;
  fileId: number;
  text: string;
  start: number;
  end: number;
  filename: string;
  externalId: string;
  confidence: Confidence;
  score: number;
}