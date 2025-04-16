export const steps = ["media", "conversation", "refinery"] as const;
export type ProjectStep = (typeof steps)[number];
