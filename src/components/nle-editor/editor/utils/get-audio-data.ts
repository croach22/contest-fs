import { pLimit } from "./p-limit";
import {
  WaveformIndex,
  WaveformIndexV1,
  WaveformIndexV2,
} from "../assets/assets";

const fetchWithCorsCatch = async (src: string, init?: RequestInit) => {
  try {
    const response = await fetch(src, {
      mode: "cors",
      referrerPolicy: "no-referrer-when-downgrade",
      ...init,
    });
    return response;
  } catch (err) {
    const error = err as Error;
    if (
      // Chrome
      error.message.includes("Failed to fetch") ||
      // Safari
      error.message.includes("Load failed") ||
      // Firefox
      error.message.includes("NetworkError when attempting to fetch resource")
    ) {
      throw new TypeError(
        `Failed to read from ${src}: ${error.message}. Does the resource support CORS?`,
      );
    }

    throw err;
  }
};
const isRemoteAsset = (asset: string) =>
  !asset.startsWith(window.origin) && !asset.startsWith("data");

type MediaUtilsAudioData = {
  channelWaveforms: Float32Array[];
  sampleRate: number;
  durationInSeconds: number;
  numberOfChannels: number;
  resultId: string;
  isRemote: boolean;
  isPrecomputedPeaks?: boolean;
};

export type ImageDimensions = { width: number; height: number };

const metadataCache: { [key: string]: MediaUtilsAudioData } = {};
const waveformChunkCache: { [key: string]: Float32Array } = {};

const limit = pLimit(3);

/**
 * Fetches a single waveform chunk from the backend
 */
const fetchWaveformChunk = async (
  baseUrl: string,
  chunkIndex: number,
): Promise<Float32Array> => {
  const chunkKey = `${baseUrl}/chunk_${String(chunkIndex).padStart(4, "0")}.bin`;

  // Check cache first
  if (waveformChunkCache[chunkKey]) {
    return waveformChunkCache[chunkKey];
  }

  const response = await fetchWithCorsCatch(chunkKey);
  const arrayBuffer = await response.arrayBuffer();
  const float32Array = new Float32Array(arrayBuffer);

  // Cache the chunk
  waveformChunkCache[chunkKey] = float32Array;

  return float32Array;
};

/**
 * Fetches waveform from backend - handles both v1 (chunked) and v2 (single file)
 */
const fetchPreprocessedWaveform = async (
  waveformIndex: WaveformIndex,
): Promise<MediaUtilsAudioData> => {
  // Detect format version and narrow type
  const version = waveformIndex.version ?? 1;

  if (version === 2) {
    // V2: Single file format (simple!)
    // Type narrowing: waveformIndex is now WaveformIndexV2
    const v2Index = waveformIndex as WaveformIndexV2;

    const response = await fetchWithCorsCatch(v2Index.waveformUrl);
    const arrayBuffer = await response.arrayBuffer();
    const waveform = new Float32Array(arrayBuffer);

    // Validate expected length
    if (waveform.length !== v2Index.numPeaks) {
      console.warn(
        `Waveform length mismatch for ${v2Index.assetId}: expected ${v2Index.numPeaks}, got ${waveform.length}`,
      );
    }

    return {
      channelWaveforms: [waveform],
      sampleRate: v2Index.peaksPerSec,
      durationInSeconds: v2Index.durationSec,
      numberOfChannels: 1,
      resultId: v2Index.assetId,
      isRemote: true,
      isPrecomputedPeaks: true,
    };
  }

  // V1: Legacy chunked format
  // Type narrowing: waveformIndex is now WaveformIndexV1
  const v1Index = waveformIndex as WaveformIndexV1;

  // Extract base URL (remove index.json from the end)
  const baseUrl = v1Index.url.replace(/\/index\.json$/, "");

  // Fetch all chunks in parallel
  const chunkPromises: Promise<Float32Array>[] = [];
  for (let i = 0; i < v1Index.numChunks; i++) {
    chunkPromises.push(fetchWaveformChunk(baseUrl, i));
  }

  const chunks = await Promise.all(chunkPromises);

  // Concatenate all chunks into a single Float32Array
  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const completeWaveform = new Float32Array(totalLength);

  let offset = 0;
  for (const chunk of chunks) {
    completeWaveform.set(chunk, offset);
    offset += chunk.length;
  }

  // The backend format is "float32_peak_mono" which means it's already peak data
  // for a single channel (mono)
  return {
    channelWaveforms: [completeWaveform],
    sampleRate: v1Index.waveformSamplesPerSec,
    durationInSeconds: v1Index.durationSec,
    numberOfChannels: 1,
    resultId: v1Index.assetId,
    isRemote: true,
    isPrecomputedPeaks: true,
  };
};

const fn = async (
  src: string,
  waveformIndex?: WaveformIndex | null,
): Promise<MediaUtilsAudioData> => {
  // Create a cache key that includes waveformIndex if available
  const cacheKey = waveformIndex ? `waveform:${waveformIndex.assetId}` : src;

  if (metadataCache[cacheKey]) {
    return metadataCache[cacheKey];
  }

  if (typeof document === "undefined") {
    throw new Error("getAudioData() is only available in the browser.");
  }

  // If we have pre-processed waveform data from the backend, use it
  if (waveformIndex) {
    try {
      const metadata = await fetchPreprocessedWaveform(waveformIndex);
      metadataCache[cacheKey] = metadata;
      return metadata;
    } catch (error) {
      // eslint-disable-next-line no-console
      console.warn(
        "Failed to fetch preprocessed waveform, falling back to audio decoding:",
        error,
      );
      // Fall through to the audio decoding method below
    }
  }

  // Fallback: decode audio using AudioContext (original behavior)
  const audioContext = new AudioContext({
    sampleRate: 48000,
  });

  const response = await fetchWithCorsCatch(src);
  const arrayBuffer = await response.arrayBuffer();

  const wave = await audioContext.decodeAudioData(arrayBuffer);

  const channelWaveforms = new Array(wave.numberOfChannels)
    .fill(true)
    .map((_, channel) => {
      return wave.getChannelData(channel);
    });

  const metadata: MediaUtilsAudioData = {
    channelWaveforms,
    sampleRate: wave.sampleRate,
    durationInSeconds: wave.duration,
    numberOfChannels: wave.numberOfChannels,
    resultId: String(Math.random()),
    isRemote: isRemoteAsset(src),
  };
  metadataCache[cacheKey] = metadata;
  return metadata;
};

/*
 * @description Takes an audio or video src, loads it and returns data and metadata for the specified source.
 * @see [Documentation](https://remotion.dev/docs/get-audio-data)
 */
export const getAudioData = (
  src: string,
  waveformIndex?: WaveformIndex | null,
) => {
  return limit(fn, src, waveformIndex);
};
