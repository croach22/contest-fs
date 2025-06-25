import React, { useState } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Icon } from "@iconify/react";
import { cn } from "@/lib/utils";

interface ActionModalProps {
  triggerText: string;
  title: string;
  placeholder: string;
  handleSubmit: (fileName: string) => void;
  creating?: boolean;
  initialFileName?: string;
  isBgColor?: boolean;
  className?: string;
}

const ActionModal = ({
  triggerText,
  title,
  placeholder,
  handleSubmit,
  isBgColor,
  creating = false,
  initialFileName,
  className,
}: ActionModalProps) => {
  const [fileName, setFileName] = useState<string>(initialFileName ?? "");

  const submitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileName) {
      alert("Filename should not be blank");
      return;
    }
    handleSubmit(fileName);
    setFileName("");
  };

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) {
          setFileName(initialFileName ?? "");
        }
      }}
    >
      <DialogTrigger
        asChild
        className={cn(
          `hover:bg-[#393939] rounded-md p-2`,
          isBgColor && "bg-[#393939]",
          className,
        )}
      >
        <div className="flex items-center cursor-pointer">
          <Icon
            icon={creating ? "mdi:plus" : "cil:pencil"}
            className="h-5 w-5 text-white mr-2 !font-extrabold"
          />
          <span className="text-white text-sm">{triggerText}</span>
        </div>
      </DialogTrigger>
      <DialogContent className="max-w-sm md:max-w-md bg-black text-white rounded-lg p-6 shadow-lg">
        <DialogHeader>
          <DialogTitle className="text-left text-xl font-semibold mb-4">
            {title}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submitForm}>
          <div className="mb-6">
            <input
              type="text"
              placeholder={placeholder}
              name="fileName"
              className="w-full bg-black text-white p-2 rounded border-[#9B9B9B] border focus:outline-none"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button
                variant="ghost"
                className="bg-[#393939] text-white rounded-md py-2 hover:bg-[#393939]"
              >
                Cancel
              </Button>
            </DialogClose>
            <DialogClose asChild>
              <Button
                className="bg-white text-black rounded-md py-2"
                type="submit"
              >
                Continue
              </Button>
            </DialogClose>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ActionModal;
