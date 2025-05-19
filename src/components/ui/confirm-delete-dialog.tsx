import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import Loader from "@/components/loader/smallLoader";
import { useState } from "react";

interface ConfirmDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  onConfirm: () => Promise<void>;
  isProcessing?: boolean;
  error?: string | null;
}

export const ConfirmDeleteDialog: React.FC<ConfirmDeleteDialogProps> = ({
  open,
  onOpenChange,
  title,
  description,
  onConfirm,
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setIsProcessing(true);
    setError(null);

    await onConfirm()
      .catch((error) => {
        const errorMessage = error ?? "Unable to delete asset";
        setError(errorMessage);
      })
      .finally(() => {
        setIsProcessing(false);
        onOpenChange(false);
      });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-black text-white rounded-lg p-6 shadow-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold mb-2">
            {title}
          </DialogTitle>
        </DialogHeader>

        <p className="mb-2 text-white">{description}</p>

        {error && <p className="mb-4 text-red-400">Error: {error}</p>}

        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            className="bg-[#393939] text-white rounded-md py-2 hover:bg-[#393939]"
            onClick={() => onOpenChange(false)}
            disabled={isProcessing}
          >
            Cancel
          </Button>

          <Button
            className="bg-red-500 text-white rounded-md py-2"
            onClick={handleConfirm}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <>
                <Loader />
                <span className="ml-2">Deleting...</span>
              </>
            ) : (
              "Delete"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ConfirmDeleteDialog;
