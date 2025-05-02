/* eslint-disable @typescript-eslint/no-explicit-any */
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { Asset } from "@/types/asset";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const getLastActiveOrganizationDetails = (
  organizationMemberships: any,
  lastActiveOrganizationId: string | null | undefined,
) => {
  const selectedOrg = organizationMemberships?.find((ele: any) => {
    return ele.organization.id === lastActiveOrganizationId;
  });
  if (selectedOrg !== undefined && selectedOrg !== null) {
    return selectedOrg.organization;
  } else {
    return "";
  }
};

export function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (reader.result === null) {
        reject("Failed to read file: result is null.");
        return;
      }
      if (typeof reader.result === "string") {
        const base64String = reader.result
          .replace("data:", "")
          .replace(/^.+,/, "");
        resolve(base64String);
      } else {
        reject(
          "File reading result is not a string. It may be an ArrayBuffer.",
        );
      }
    };
    reader.onerror = (error) => {
      reject(`Error reading file: ${error}`);
    };
    reader.readAsDataURL(file);
  });
}

export const centsToDollars = (cents: number): number => {
  return cents / 100;
};

// Convert cents to dollars for display
export const centsToDollarsStr = (cents: number): string => {
  return centsToDollars(cents).toFixed(2);
};

// Convert dollars for display
export const dollarsToDollarsStr = (dollars: number): string => {
  return dollars.toFixed(2);
};

export const centsToDollarsCurrencyStr = (cents: number): string => {
  return `$${centsToDollarsStr(cents)}`;
};

// Convert dollars to cents for backend
export const dollarsToCents = (dollars?: string): number | undefined => {
  if (dollars) {
    return Math.round(parseFloat(dollars) * 100);
  }
};

export const encodeEventId = (eventId: string): string => {
  return `v2-${btoa(eventId)}`;
};

export const decodeEventId = (eventId?: string): string | undefined => {
  return eventId
    ? eventId.startsWith("v2-")
      ? atob(eventId?.split("v2-")[1]) // V2: Base 64 Encoding Variant
      : Number(eventId).toString() // V1: Numeric Variant
    : undefined;
};

export const buildS3Url = (s3Bucket: string, s3Key: string) => {
  return `https://${s3Bucket}.s3.amazonaws.com/${s3Key}`;
};

export const resizeImage = (
  file: File,
  maxWidth: number,
  maxHeight: number,
): Promise<File> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxWidth) {
          height *= maxWidth / width;
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width *= maxHeight / height;
          height = maxHeight;
        }
      }

      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
      }

      canvas.toBlob(
        (blob) => {
          resolve(
            new File([blob as Blob], file.name, {
              type: "image/jpeg",
              lastModified: Date.now(),
            }),
          );
        },
        "image/jpeg",
        0.9,
      );
    };
    img.src = URL.createObjectURL(file);
  });
};

// function to convert valid date format
export function formatDate(dateString: string) {
  const dateObject = new Date(dateString);
  return dateObject.toLocaleDateString("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

// function to convert ms to HH:MM:SS
export const formatTime = (milliseconds: number) => {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = Math.floor(totalSeconds % 60);
  if (hours > 0) {
    return `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}:${remainingSeconds.toString().padStart(2, "0")}`;
  } else {
    return `${minutes.toString().padStart(2, "0")}:${remainingSeconds
      .toString()
      .padStart(2, "0")}`;
  }
};

export const formatTimeSecond = (seconds: number | null | undefined) => {
  if (typeof seconds !== "number" || isNaN(seconds) || seconds < 0) {
    return "-";
  }
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}:${remainingSeconds.toString().padStart(2, "0")}`;
  } else {
    return `${minutes.toString().padStart(2, "0")}:${remainingSeconds
      .toString()
      .padStart(2, "0")}`;
  }
};
export const formatTimeHours = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  return `${hours.toString().padStart(2, "0")}:${minutes
    .toString()
    .padStart(2, "0")}:${remainingSeconds.toString().padStart(2, "0")}`;
};

export const formatSecondTimeReadable = (seconds: number): string => {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hrs > 0) {
    return `${hrs} ${hrs > 1 ? "hours" : "hour"} ${mins} minutes`;
  } else if (mins > 0) {
    return `${mins} ${mins > 1 ? "minutes" : "minute"}`;
  } else {
    return `${secs} seconds`;
  }
};

export enum LoginType {
  default,
  signIn,
  signUp,
}

export function formatFileSize(bytes: string | null | undefined | number) {
  const numericBytes = typeof bytes === "string" ? Number(bytes) : bytes;

  if (
    numericBytes === null ||
    numericBytes === undefined ||
    isNaN(numericBytes)
  ) {
    return "-";
  }

  if (numericBytes === 0) return "0 Bytes";
  const units = ["Bytes", "KB", "MB", "GB", "TB", "PB"];
  const index = Math.floor(Math.log(numericBytes) / Math.log(1024));
  const size = (numericBytes / Math.pow(1024, index)).toFixed(2);
  return `${size} ${units[index]}`;
}

export function getAssetUrl(assetId: number, assets: Asset[]): string {
  const found = assets.find((a) => a.id === assetId);
  return found?.variants?.hls?.p720?.video_url ?? "";
}

export function formatSecondsToPlaybackTime(s: number): string {
  if (s < 0) {
    return "00:00";
  }
  return `${Math.floor(s / 60)
    .toString()
    .padStart(2, "0")}:${Math.floor(s % 60)
    .toString()
    .padStart(2, "0")}`;
}
