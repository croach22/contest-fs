import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import projectsService from "@/services/projects.service";
import type { Project, UpdateProject } from "@/types/project";

interface UseProjectItemActionsProps {
  project: Project;
  onProjectDeleted?: () => void;
  onProjectRenamed?: (updatedProject: Project) => void;
  onProjectDuplicated?: (newProject: Project) => void;
}

export function useProjectItemActions({
  project,
  onProjectDeleted,
  onProjectRenamed,
  onProjectDuplicated,
}: UseProjectItemActionsProps) {
  const { toast } = useToast();

  const [actionsOpen, setActionsOpen] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDuplicating, setIsDuplicating] = useState(false);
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

  const handleDuplicate = async () => {
    try {
      setIsDuplicating(true);
      const sourceProject = await projectsService.getProjectById(project.id);
      if (!sourceProject) {
        throw new Error("Missing project details");
      }

      const duplicateName = project.name.includes("Copy")
        ? `${project.name} (Copy)`
        : `${project.name} Copy`;
      const createdProject = await projectsService.createProject({
        name: duplicateName,
        organization_id: sourceProject.organization_id,
        folder_id: sourceProject.folder_id,
      });

      if (!createdProject) {
        throw new Error("Failed to create duplicate project");
      }

      const updatePayload: Partial<UpdateProject> = {};
      if (sourceProject.remotion_metadata) {
        updatePayload.remotion_metadata = sourceProject.remotion_metadata;
      }
      if (sourceProject.project_assets?.length) {
        updatePayload.project_assets = sourceProject.project_assets.map(
          (asset) => ({
            asset_id: asset.asset_id,
          }),
        );
      }
      if (sourceProject.project_tracks?.length) {
        updatePayload.project_tracks = sourceProject.project_tracks;
      }
      if (sourceProject.project_clips?.length) {
        updatePayload.project_clips = sourceProject.project_clips;
      }

      let duplicatedProject = createdProject;
      if (Object.keys(updatePayload).length > 0) {
        try {
          const updatedProject = await projectsService.updateProject(
            createdProject.id,
            updatePayload,
          );
          if (updatedProject) {
            duplicatedProject = updatedProject;
          }
        } catch (updateError) {
          console.warn("Failed to copy project content", updateError);
        }
      }

      toast({
        title: "Success",
        description: "Project duplicated",
      });
      onProjectDuplicated?.(duplicatedProject);
      return duplicatedProject;
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not duplicate project",
      });
      return null;
    } finally {
      setIsDuplicating(false);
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
    handleDuplicate,
    isDuplicating,
  };
}
