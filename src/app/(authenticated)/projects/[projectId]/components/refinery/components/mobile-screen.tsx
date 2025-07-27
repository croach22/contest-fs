"use client";

import CopyLinkButton from "@/components/copy-link-button";
import { CheckCircle2 } from "lucide-react";

const RefineryMobileScreen = () => {
  return (
    <main className="flex flex-col items-center px-8 py-6 overflow-y-auto w-full h-[calc(100vh-40px)] lg:h-screen gap-4 lg:gap-8">
      <CheckCircle2 className="h-16 w-16 text-green-500" />
      <div className="text-center space-y-4">
        <h1 className="text-2xl lg:text-4xl font-bold text-white mb-2">
          Your video draft is ready!
        </h1>
        <p className="text-neutral-400 text-center">
          We don’t support the full Clik experience on mobile yet. Sign in to
          Clik on your desktop to edit your video.
        </p>
      </div>
      <CopyLinkButton />
    </main>
  );
};

export default RefineryMobileScreen;
