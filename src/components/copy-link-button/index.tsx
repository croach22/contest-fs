"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";

import { CheckCircle2, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

const CopyLinkButton = () => {
  const [linkCopied, setLinkCopied] = useState(false);
  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  return (
    <Button
      className={cn(
        "bg-black border border-white rounded-full hover:bg-neutral-800 text-white lg:hidden",
        linkCopied &&
          "opacity-50 cursor-not-allowed text-green-500 border-green-500",
      )}
      onClick={handleCopyLink}
    >
      {linkCopied ? (
        <CheckCircle2 className="mr-2 text-green-500" />
      ) : (
        <Copy className="mr-2" />
      )}
      {linkCopied ? "Link Copied!" : "Copy Link for Desktop"}
    </Button>
  );
};

export default CopyLinkButton;
