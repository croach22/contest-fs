"use client";

import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { X, Zap, Check, Copy, Monitor } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Project } from "@/types/project";

export function LiteVersionBanner({ project }: { project: Project }) {
  const { user } = useUser();
  const storageKey = `lite-banner-dismissed-${project.id}`;

  const [dismissed, setDismissed] = useState(false);
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);
  const [email, setEmail] = useState("");

  // Read localStorage on mount (SSR-safe)
  useEffect(() => {
    setDismissed(localStorage.getItem(storageKey) === "true");
  }, [storageKey]);

  // Pre-fill email once Clerk user loads
  useEffect(() => {
    if (user?.emailAddresses[0]?.emailAddress) {
      setEmail(user.emailAddresses[0].emailAddress);
    }
  }, [user]);

  const dismiss = (e: React.MouseEvent) => {
    e.stopPropagation();
    localStorage.setItem(storageKey, "true");
    setDismissed(true);
  };

  const handleSend = () => {
    setSent(true);
    setTimeout(() => {
      setOpen(false);
      // Reset for next open
      setTimeout(() => setSent(false), 300);
    }, 2000);
  };

  const handleCopy = () => {
    void navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClose = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      setTimeout(() => setSent(false), 300);
    }
  };

  if (dismissed) return null;

  return (
    <>
      {/* Ribbon */}
      <button
        onClick={() => setOpen(true)}
        className="w-full flex-shrink-0 flex items-center gap-2 px-3 py-2 bg-neutral-900 border-b border-neutral-800 text-left group"
        style={{ borderLeft: "3px solid rgb(245 158 11)" }}
      >
        <Zap className="size-3.5 text-amber-400 flex-shrink-0" fill="currentColor" />
        <span className="text-xs text-neutral-300 flex-1 leading-tight">
          <span className="text-amber-400 font-medium">Lite version</span>
          {" — access 10x more features on desktop"}
        </span>
        <span className="text-xs text-neutral-500 group-hover:text-neutral-300 transition-colors mr-1">
          Open
        </span>
        <div
          role="button"
          aria-label="Dismiss"
          onClick={dismiss}
          className="p-0.5 rounded text-neutral-600 hover:text-neutral-300 transition-colors"
        >
          <X className="size-3.5" />
        </div>
      </button>

      {/* Modal */}
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="bg-neutral-900 border-neutral-800 text-white max-w-sm mx-4">
          <DialogHeader>
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-amber-400/10 mb-2">
              <Monitor className="size-5 text-amber-400" />
            </div>
            <DialogTitle className="text-white">Continue on desktop</DialogTitle>
            <DialogDescription className="text-neutral-400">
              Get the full editor — media library, captions, storyboard, AI cuts and more.
            </DialogDescription>
          </DialogHeader>

          {sent ? (
            <div className="flex flex-col items-center gap-3 py-6">
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-green-500/10">
                <Check className="size-6 text-green-400" />
              </div>
              <p className="text-sm text-neutral-300 font-medium">Check your inbox</p>
              <p className="text-xs text-neutral-500 text-center">
                We sent the link to {email}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4 pt-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="email-input" className="text-neutral-300 text-sm">
                  Your email
                </Label>
                <Input
                  id="email-input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="bg-neutral-800 border-neutral-700 text-white placeholder:text-neutral-500 focus-visible:ring-amber-400/50"
                />
              </div>

              <Button
                onClick={handleSend}
                disabled={!email}
                className="w-full bg-amber-400 hover:bg-amber-300 text-black font-semibold disabled:opacity-50"
              >
                Send link
              </Button>

              <button
                onClick={handleCopy}
                className="flex items-center justify-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-300 transition-colors py-1"
              >
                {copied ? (
                  <>
                    <Check className="size-3.5 text-green-400" />
                    <span className="text-green-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" />
                    Copy link instead
                  </>
                )}
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
