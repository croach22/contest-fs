export function openHelpBeacon() {
  if (typeof window !== "undefined" && window.Beacon) {
    window.Beacon("open");
  }
}
