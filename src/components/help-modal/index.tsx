"use client";

import { CircleHelp } from "lucide-react";

export function HelpModal() {
  const handleOpenSupport = () => {
    if (typeof window !== "undefined" && window.Beacon) {
      window.Beacon("open");
    }
  };

  return (
    <button
      onClick={handleOpenSupport}
      className="w-full p-3 flex flex-col items-center gap-1 rounded-md transition-all border-2 border-white/20 hover:border-white/40 hover:bg-white/5"
    >
      <CircleHelp className="size-4 text-neutral-200" />
      <span className="text-neutral-200 text-xs font-medium">Need Help?</span>
    </button>
  );
}
