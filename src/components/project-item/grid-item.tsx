"use client";

import { formatDate } from "@/lib/utils";
import type { Project } from "@/types/project";
import Link from "next/link";
import { useState } from "react";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import projectsService from "@/services/projects.service";
import { useRouter } from "next/navigation";
import ConfirmDeleteDialog from "@/components/ui/confirm-delete-dialog";

interface ProjectGridItemProps {
  project: Project;
}

export default function ProjectGridItem({
  project,
}: Readonly<ProjectGridItemProps>) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const router = useRouter();

  const handleDeleteClick = () => {
    setShowDeleteDialog(true);
  };

  const executeProjectDelete = async () => {
    setIsDeleting(true);
    setDeleteError(null);

    try {
      const result = await projectsService.deleteProject(project.id);

      if (result.success) {
        toast({
          title: "Success",
          description: "Project deleted successfully",
        });
        router.refresh(); // o router.push("/projects")
      } else {
        setDeleteError(result.error || "Unable to delete project");
        if (result.details) {
          console.error("Details:", result.details);
        }
        toast({
          variant: "destructive",
          title: "Error",
          description: result.error || "Unable to delete project",
        });
      }
    } catch (error) {
      console.error("Error deleting project:", error);
      setDeleteError("Error processing request");
      toast({
        variant: "destructive",
        title: "Error",
        description: "Error processing request",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <div className="group flex flex-col">
        <Link
          className="flex-1"
          href="/projects/[id]"
          as={`/projects/${project.id}`}
        >
          <div className="p-4 bg-neutral-800 rounded-md text-white flex items-start justify-between group-hover:bg-neutral-700 transition-colors">
            <div className="w-full">
              <h2 className="font-semibold truncate max-w-[90%] text-base group-hover:text-white/90">
                {project.name}
              </h2>
              <p className="text-[12px] mt-1 text-neutral-400">
                {formatDate(project?.created_time)}
              </p>
            </div>
          </div>
        </Link>

        <div className="mt-2 flex justify-end">
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDeleteClick}
            className="ml-2"
          >
            Eliminar
          </Button>
        </div>
      </div>

      <ConfirmDeleteDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        title="Delete Project"
        description={`Are you sure you want to delete ${project.name}? This action cannot be undone.`}
        onConfirm={executeProjectDelete}
        isProcessing={isDeleting}
        error={deleteError}
      />
    </>
  );
}
