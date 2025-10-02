export const assetKeyFor = (
  filename: string | undefined,
  size: number | undefined,
): string => {
  return `${(filename ?? "").toLowerCase()}__${size ?? -1}`;
};
