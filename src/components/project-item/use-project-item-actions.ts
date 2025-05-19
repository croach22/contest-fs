import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import projectsService from "@/services/projects.service";
import type { Project } from "@/types/project";

interface UseProjectItemActionsProps {
  project: Project;
  onProjectDeleted?: () => void;
  onProjectRenamed?: (updatedProject: Project) => void;
}

export function useProjectItemActions({
  project,
  onProjectDeleted,
  onProjectRenamed,
}: UseProjectItemActionsProps) {
  const { toast } = useToast();

  const [actionsOpen, setActionsOpen] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [name, setName] = useState(project.name);
  const [newName, setNewName] = useState(project.name);

  const handleDelete = async () => {
    try {
      const { error } = await projectsService.deleteProject(project.id);
      if (error) {
        console.log(error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Could not delete project",
        });
      } else {
        toast({
          title: "Success",
          description: "Project successfully deleted",
        });
        if (onProjectDeleted) {
          onProjectDeleted();
        }
      }
    } catch {
      toast({
        variant: "destructive",
        title: "Error",
        description: "An error occurred while deleting the project",
      });
    }
  };

  const handleRename = async () => {
    if (!newName.trim()) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Project name cannot be empty",
      });
      return;
    }

    if (!newName.trim() || newName === project.name) {
      setIsRenaming(false);
      return;
    }

    try {
      const updatedProject = await projectsService.updateProject(project.id, {
        name: newName.trim(),
      });

      if (updatedProject) {
        setNewName(updatedProject.name);
        setName(updatedProject.name);
        toast({
          title: "Success",
          description: "Project name has been updated",
        });
        if (onProjectRenamed) {
          onProjectRenamed(updatedProject);
        }
      }
    } catch {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not rename project",
      });
    } finally {
      setIsRenaming(false);
    }
  };

  return {
    actionsOpen,
    setActionsOpen,
    isRenaming,
    setIsRenaming,
    showDeleteDialog,
    setShowDeleteDialog,
    name,
    setName,
    newName,
    setNewName,
    handleDelete,
    handleRename,
  };
}
