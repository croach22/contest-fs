import type {
  StoryblocksDownloadResponse,
  StoryblocksMediaType,
  StoryblocksSearchResponse,
} from "@/types/stock-media";

class StoryblocksService {
  async search(
    params: {
      query: string;
      mediaType: StoryblocksMediaType;
      projectId: number;
      page?: number;
      pageSize?: number;
    },
  ): Promise<StoryblocksSearchResponse> {
    const searchParams = new URLSearchParams({
      q: params.query,
      mediaType: params.mediaType,
      projectId: String(params.projectId),
      page: String(params.page ?? 1),
      pageSize: String(params.pageSize ?? 25),
    });

    const res = await fetch(`/api/storyblocks/search?${searchParams.toString()}`);
    const data = (await res.json().catch(() => ({}))) as
      | StoryblocksSearchResponse
      | { message?: string };

    if (!res.ok) {
      throw new Error(
        "message" in data && typeof data.message === "string"
          ? data.message
          : "Failed to search Storyblocks",
      );
    }

    return data as StoryblocksSearchResponse;
  }

  async getLicensedUrl(params: {
    assetId: string;
    mediaType: StoryblocksMediaType;
    projectId: number;
  }): Promise<StoryblocksDownloadResponse> {
    const res = await fetch("/api/storyblocks/download", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(params),
    });

    const data = (await res.json().catch(() => ({}))) as
      | StoryblocksDownloadResponse
      | { message?: string };

    if (!res.ok) {
      throw new Error(
        "message" in data && typeof data.message === "string"
          ? data.message
          : "Failed to fetch licensed Storyblocks URL",
      );
    }

    return data as StoryblocksDownloadResponse;
  }

  async downloadForImport(params: {
    assetId: string;
    mediaType: StoryblocksMediaType;
    projectId: number;
    title?: string;
  }): Promise<File> {
    const res = await fetch("/api/storyblocks/import", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(params),
    });

    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { message?: string };
      throw new Error(data.message ?? "Failed to import Storyblocks asset");
    }

    const blob = await res.blob();
    const headerName =
      res.headers.get("x-storyblocks-filename") ??
      res.headers
        .get("content-disposition")
        ?.match(/filename=\"?([^\";]+)\"?/i)?.[1] ??
      `${params.title ?? `storyblocks-${params.assetId}`}`;

    return new File([blob], headerName, { type: blob.type || "application/octet-stream" });
  }
}

const storyblocksService = new StoryblocksService();
export default storyblocksService;
