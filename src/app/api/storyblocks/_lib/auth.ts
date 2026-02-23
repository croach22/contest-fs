import crypto from "node:crypto";
import type { StoryblocksMediaType } from "@/types/stock-media";

// Storyblocks allows EXPIRES up to 36h ahead. Leave a small margin for clock skew.
const AUTH_EXPIRY_SECONDS = 24 * 60 * 60 + 55 * 60;

export const STORYBLOCKS_PREFIXES: Record<StoryblocksMediaType, string> = {
  video: "https://api.videoblocks.com/api/v2/videos",
  image: "https://api.graphicstock.com/api/v2/images",
  music: "https://api.audioblocks.com/api/v2/audio",
  sfx: "https://api.audioblocks.com/api/v2/audio",
};

export const getStoryblocksCredentials = () => {
  const privateKey = process.env.STORYBLOCKS_PRIVATE_KEY;
  const publicKey = process.env.STORYBLOCKS_PUBLIC_KEY;
  if (!privateKey || !publicKey) {
    throw new Error("Storyblocks API is not configured");
  }
  return { privateKey, publicKey };
};

export const createStoryblocksAuthParams = ({
  prefixUrl,
  endpointPath,
  publicKey,
  privateKey,
}: {
  prefixUrl: string;
  endpointPath: string;
  publicKey: string;
  privateKey: string;
}) => {
  const expires = Math.floor(Date.now() / 1000) + AUTH_EXPIRY_SECONDS;
  const pathname = new URL(`${prefixUrl}/${endpointPath}`).pathname;
  const hmac = crypto
    .createHmac("sha256", `${privateKey}${expires}`)
    .update(pathname)
    .digest("hex");

  return {
    APIKEY: publicKey,
    EXPIRES: String(expires),
    HMAC: hmac,
  };
};

export const getStoryblocksPrefixUrl = (mediaType: StoryblocksMediaType) =>
  STORYBLOCKS_PREFIXES[mediaType];

