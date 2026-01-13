"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { BookOpen, MessageCircle, CircleHelp } from "lucide-react";

export function HelpModal() {
  const [open, setOpen] = useState(false);

  const handleOpenDocs = () => {
    window.open("https://clik.vision", "_blank");
    setOpen(false);
  };

  const handleOpenSupport = () => {
    if (typeof window !== "undefined" && window.Beacon) {
      window.Beacon("open");
    }
    setOpen(false);
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="w-full p-3 flex flex-col items-center gap-1 rounded-md transition-all border-2 border-white/20 hover:border-white/40 hover:bg-white/5"
      >
        <CircleHelp className="size-4 text-neutral-200" />
        <span className="text-neutral-200 text-xs font-medium">Need Help?</span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md bg-neutral-900 border-neutral-700">
          <DialogHeader>
            <DialogTitle className="text-white">
              How can we help you?
            </DialogTitle>
            <DialogDescription className="text-neutral-400">
              Choose the option that best fits your needs
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {/* Documentation Option */}
            <button
              onClick={handleOpenDocs}
              className="flex items-start gap-4 p-4 rounded-lg border-2 border-neutral-700 hover:border-blue-500 hover:bg-blue-500/10 transition-all duration-200 text-left group"
            >
              <div className="p-2 rounded-lg bg-blue-500/20 text-blue-400 group-hover:bg-blue-500 group-hover:text-white transition-colors">
                <BookOpen className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-white mb-1">
                  Browse Documentation
                </h3>
                <p className="text-sm text-neutral-400">
                  Find guides, tutorials, and detailed information about
                  features
                </p>
              </div>
            </button>

            {/* Support Widget Option */}
            <button
              onClick={handleOpenSupport}
              className="flex items-start gap-4 p-4 rounded-lg border-2 border-neutral-700 hover:border-green-500 hover:bg-green-500/10 transition-all duration-200 text-left group"
            >
              <div className="p-2 rounded-lg bg-green-500/20 text-green-400 group-hover:bg-green-500 group-hover:text-white transition-colors">
                <MessageCircle className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-white mb-1">
                  Contact Support
                </h3>
                <p className="text-sm text-neutral-400">
                  Chat with our support team to receive personalized assistance
                  or leave feedback
                </p>
              </div>
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
