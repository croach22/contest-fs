declare module "cookies-next/client";
declare module "react-dropbox-chooser";

interface BeaconAPI {
  (method: "init", id: string): void;
  (method: "open" | "close" | "toggle" | "destroy"): void;
  (method: "config", options: Record<string, unknown>): void;
  (method: "navigate", route: string): void;
  (method: "search", query: string): void;
  (method: "article", articleId: string): void;
  (
    method: "identify",
    user: { name?: string; email?: string; [key: string]: unknown },
  ): void;
  (
    method: "prefill",
    form: { name?: string; email?: string; subject?: string; text?: string },
  ): void;
  (method: "reset"): void;
  (method: "logout"): void;
  (method: "event", eventName: string): void;
  (method: "on" | "off" | "once", event: string, callback: () => void): void;
  readyQueue: Array<{ method: string; options?: unknown; data?: unknown }>;
}

interface Window {
  Beacon: BeaconAPI;
}
