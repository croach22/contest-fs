// Helper function to check deep equality (optional, improves efficiency)
export function isEqual(a: object, b: object) {
  return JSON.stringify(a) === JSON.stringify(b);
}

// Helper function to check if two arrays of objects are equal
export function arraysAreEqual(a: object[], b: object[]) {
  if (a.length !== b.length) return false;
  return a.every((item, index) => isEqual(item, b[index]));
}
