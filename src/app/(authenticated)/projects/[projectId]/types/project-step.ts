export const steps = ["media", "refinery"] as const;
export type ProjectStep = (typeof steps)[number];
