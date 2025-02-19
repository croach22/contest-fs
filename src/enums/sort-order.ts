export const sortOrders = ["new", "old", "a-z", "z-a"] as const;
export type SortOrder = (typeof sortOrders)[number];
