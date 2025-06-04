export const searchModes = ["visual", "conversation"] as const;
export type SearchMode = (typeof searchModes)[number];
