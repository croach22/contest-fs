import { getPresignedURL, completeUpload, cancelUpload } from "@/lib/s3Utils";

interface IUploaderOptions {
  file: File;
  bucket?: string;
  key?: string;
  chunkSize?: number;
  threadsQuantity?: number;
}

class Uploader {
  public chunkSize: number;
  public threadsQuantity: number;
  public file: File;
  public uploadedParts: { PartNumber: number; ETag: string }[];
  public onProgressFn: (progress: { sent: number; percentage: number; total: number, timeLeft: number }) => void;
  public onFinishedFn: () => void;
  public onErrorFn: (error: unknown) => void;
  private uploadId: string | null = null;
  private key: string | null = null;
  private parts: { PartNumber: number; signedUrl: string }[];
  private activeConnections: Record<number, XMLHttpRequest | null> = {};
  private aborted = false;
  private readonly startTimestamp = Date.now();

  constructor(options: IUploaderOptions) {
    this.chunkSize = options.chunkSize ?? 50 * 1024 * 1024; // Default 50MB chunk size
    this.threadsQuantity = options.threadsQuantity ?? 10; // Default 5 parallel uploads
    this.file = options.file;
    this.uploadedParts = [];
    this.parts = [];
    this.onProgressFn = () => {};
    this.onFinishedFn = () => {};
    this.onErrorFn = () => {};
  }

  async start(sub: string, organizationId: string) {
    try {
      await getPresignedURL(this.file, sub, organizationId, async (response) => {
        if (this.aborted) throw new Error("Upload aborted");
        this.uploadId = response.uploadId;
        this.key = response.key;

        // Store parts and start uploading
        this.parts = response.urls.map((url, index) => ({
          PartNumber: index + 1,
          signedUrl: url.url,
        }));

        for (let i = 0; i < Math.min(this.threadsQuantity, this.parts.length); i++) {
          this.sendNext();
        }
      });
    } catch (error) {
      if (!this.aborted) {
        console.error("Error initializing upload:", error);
        this.onErrorFn(error);
      }
    }
  }

  private sendNext(retry = 0) {
    // Limit active connections to `threadsQuantity`
    if (Object.keys(this.activeConnections).length >= this.threadsQuantity) {
      return;
    }

    // If no more parts to upload, complete the upload
    if (this.parts.length === 0) {
      if (Object.keys(this.activeConnections).length === 0) {
        this.completeUpload();
      }
      return;
    }

    const part = this.parts.shift(); // Get the next chunk
    if (!part || this.aborted) return;

    const start = (part.PartNumber - 1) * this.chunkSize;
    const end = Math.min(start + this.chunkSize, this.file.size);
    const chunk = this.file.slice(start, end);

    this.uploadChunk(part, chunk)
      .then(() => this.sendNext())
      .catch((error) => {
        if (this.aborted) {
          this.completeUpload();
          return;
        }

        // Retry logic with exponential backoff
        if (retry <= 6) {
          const backoff = 2 ** retry * 100;
          console.warn(`Retrying part ${part.PartNumber} in ${backoff}ms...`);
          setTimeout(() => {
            this.parts.unshift(part); // Re-add part to the queue
            this.sendNext(retry + 1);
          }, backoff);
        } else {
          console.error(`Part ${part.PartNumber} failed after retries.`);
          this.onErrorFn(error);
        }
      });
  }

  private async uploadChunk(part: { PartNumber: number; signedUrl: string }, chunk: Blob) {
    return new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", part.signedUrl, true);

      this.activeConnections[part.PartNumber] = xhr;

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percentage = Math.round((event.loaded / this.file.size) * 100);
          const elapsed = Date.now() - this.startTimestamp;
          const speed = event.loaded / (elapsed / 1000);
          const timeLeft = (this.file.size - event.loaded) / speed;
          this.onProgressFn({ sent: event.loaded, percentage, total: this.file.size, timeLeft });
        }
      };

      xhr.onload = () => {
        if (xhr.status === 200) {
          const eTag = xhr.getResponseHeader("ETag");
          if (eTag) {
            this.uploadedParts.push({ PartNumber: part.PartNumber, ETag: eTag.replace(/"/g, "") });
            delete this.activeConnections[part.PartNumber];
            resolve();
          } else {
            reject(new Error("ETag missing in response"));
          }
        } else {
          reject(new Error(`Chunk upload failed with status ${xhr.status}`));
        }
      };

      xhr.onerror = () => reject(new Error("Chunk upload error"));
      xhr.onabort = () => reject(new Error("Chunk upload aborted"));
      xhr.send(chunk);
    });
  }

  private async completeUpload() {
    if (!this.uploadId || !this.key) {
      throw new Error("Upload ID or key is missing");
    }

    if (!this.aborted) {
      try {
        await completeUpload(this.key, this.uploadId, this.uploadedParts);
        this.onFinishedFn();
      } catch (error) {
        console.error("Error completing upload:", error);
        this.onErrorFn(error);
      }
    }
  }

  async cancel() {
    if (!this.uploadId || !this.key) {
      throw new Error("Upload ID or key is missing");
    }

    this.aborted = true;
    Object.values(this.activeConnections).forEach((xhr) => xhr?.abort());
    this.activeConnections = {};

    try {
      await cancelUpload(this.key, this.uploadId);
      console.log("Upload canceled successfully");
    } catch (error) {
      console.error("Error canceling upload:", error);
      this.onErrorFn(error);
    }
  }

  onProgress(callback: (progress: { sent: number; percentage: number; total: number, timeLeft: number }) => void) {
    this.onProgressFn = callback;
    return this;
  }

  onError(callback: (error: unknown) => void) {
    this.onErrorFn = callback;
    return this;
  }

  onFinished(callback: () => void) {
    this.onFinishedFn = callback;
    return this;
  }
}

export default Uploader;
