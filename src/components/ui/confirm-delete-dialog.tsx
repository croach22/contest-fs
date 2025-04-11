import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Loader from "@/components/loader/smallLoader";

interface Project {
  id: number;
  name: string;
}

interface ConfirmDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  onConfirm: () => Promise<void>;
  isProcessing?: boolean;
  error?: string | null;
  usedInProjects?: Project[];
}

export const ConfirmDeleteDialog: React.FC<ConfirmDeleteDialogProps> = ({
  open,
  onOpenChange,
  title,
  description,
  onConfirm,
  isProcessing = false,
  error = null,
  usedInProjects = [],
}) => {
  const hasUsage = usedInProjects && usedInProjects.length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-black text-white rounded-lg p-6 shadow-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold mb-2">
            {hasUsage ? "Warning" : title}
          </DialogTitle>
        </DialogHeader>

        {hasUsage ? (
          <>
            <p className="mb-2 text-red-400">
              This element is being used in the following projects:
            </p>
            <ul className="mb-4 list-disc pl-5">
              {usedInProjects.map((project) => (
                <li key={project.id}>{project.name}</li>
              ))}
            </ul>
            <p className="mb-4">
              Deleting this element will affect these projects. It is
              recommended to review the projects before deleting.
            </p>
          </>
        ) : (
          <p className="mb-2 text-white">{description}</p>
        )}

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

          {hasUsage ? (
            <Link href={`/projects/${usedInProjects[0].id}`}>
              <Button
                className="bg-blue-500 text-white rounded-md py-2"
                onClick={() => onOpenChange(false)}
              >
                View project
              </Button>
            </Link>
          ) : (
            <Button
              className="bg-red-500 text-white rounded-md py-2"
              onClick={onConfirm}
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
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ConfirmDeleteDialog;
