import { pLimit } from "./p-limit";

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
};

export type ImageDimensions = { width: number; height: number };

// Track in-flight decodes to avoid duplicate work, but don't cache waveforms
// (they're huge - 100MB-2GB+ per file). We only need them temporarily to extract peaks.
const inFlightDecodes = new Map<string, Promise<MediaUtilsAudioData>>();

const limit = pLimit(3);

const fn = async (src: string): Promise<MediaUtilsAudioData> => {
  // Check if there's already a decode in progress for this URL
  const existing = inFlightDecodes.get(src);
  if (existing) {
    return existing;
  }

  const decodePromise = (async () => {
    if (typeof document === "undefined") {
      throw new Error("getAudioData() is only available in the browser.");
    }

    const audioContext = new AudioContext({
      sampleRate: 48000,
    });

    const response = await fetchWithCorsCatch(src);
    const arrayBuffer = await response.arrayBuffer();

    const wave = await audioContext.decodeAudioData(arrayBuffer);

    // Extract channel data and COPY it to break the reference to AudioBuffer
    // This allows the AudioBuffer and ArrayBuffer to be garbage collected
    // even while we process the waveforms for peak extraction
    const channelWaveforms = new Array(wave.numberOfChannels)
      .fill(true)
      .map((_, channel) => {
        const channelData = wave.getChannelData(channel);
        // Copy the data to a new Float32Array to break the AudioBuffer reference
        return new Float32Array(channelData);
      });

    // Clear the AudioBuffer reference to help GC
    // Note: We can't explicitly free the AudioBuffer, but copying the data
    // allows it to be GC'd once the promise resolves and channelWaveforms are processed

    const metadata: MediaUtilsAudioData = {
      channelWaveforms,
      sampleRate: wave.sampleRate,
      durationInSeconds: wave.duration,
      numberOfChannels: wave.numberOfChannels,
      resultId: String(Math.random()),
      isRemote: isRemoteAsset(src),
    };

    return metadata;
  })();

  // Store the promise to deduplicate concurrent requests
  inFlightDecodes.set(src, decodePromise);

  try {
    const result = await decodePromise;
    // Remove from in-flight after completion
    // Note: We intentionally don't cache the waveforms - they're too large
    // The audioPeaksCache in timeline-item-waveform.tsx caches the final peak data
    return result;
  } finally {
    // Clean up after a short delay to allow concurrent requests to share the result
    setTimeout(() => {
      inFlightDecodes.delete(src);
    }, 1000);
  }
};

/*
 * @description Takes an audio or video src, loads it and returns data and metadata for the specified source.
 * @see [Documentation](https://remotion.dev/docs/get-audio-data)
 */
export const getAudioData = (src: string) => {
  return limit(fn, src);
};
