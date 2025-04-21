"use client";

import { formatDate } from "@/lib/utils";
import type { Project } from "@/types/project";
import Link from "next/link";
import { Icon } from "@iconify/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import projectsService from "@/services/projects.service";
import { useToast } from "@/hooks/use-toast";

interface ProjectListItemProps {
  project: Project;
  onProjectDeleted?: () => void;
  onProjectRenamed?: (updatedProject: Project) => void;
}

export default function ProjectListItem({
  project,
  onProjectDeleted,
  onProjectRenamed,
}: Readonly<ProjectListItemProps>) {
  const { toast } = useToast();
  const [isRenaming, setIsRenaming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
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

  return (
    <div className="group flex items-center rounded-md w-full bg-neutral-900 hover:bg-neutral-800 transition-colors">
      <Link
        href="/projects/[id]"
        as={`/projects/${project.id}`}
        className="flex-1 grid grid-cols-12 gap-4 px-6 py-4"
      >
        <div className="col-span-3">
          <h2 className="font-medium text-white text-sm group-hover:text-white/90">
            {name}
          </h2>
        </div>
        <div className="col-span-2">
          <p className="text-sm text-neutral-300">
            {formatDate(project?.created_time)}
          </p>
        </div>
      </Link>

      {/* Three dots menu */}
      <div className="px-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="p-2 rounded-full hover:bg-neutral-700 text-white focus:outline-none">
              <Icon icon="heroicons:ellipsis-vertical" className="w-5 h-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-neutral-800 text-white border-neutral-700">
            <DropdownMenuItem
              className="cursor-pointer hover:bg-neutral-700 focus:bg-neutral-700"
              onClick={() => setIsRenaming(true)}
            >
              <Icon icon="heroicons:pencil" className="w-4 h-4 mr-2" />
              Rename
            </DropdownMenuItem>

            <DropdownMenuItem
              className="cursor-pointer text-red-400 hover:bg-neutral-700 focus:bg-neutral-700"
              onClick={() => setIsDeleting(true)}
            >
              <Icon icon="heroicons:trash" className="w-4 h-4 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Rename dialog */}
      {isRenaming && (
        <Dialog open={isRenaming} onOpenChange={setIsRenaming}>
          <DialogContent className="bg-neutral-900 text-white border-neutral-700">
            <DialogHeader>
              <DialogTitle>Rename Project</DialogTitle>
            </DialogHeader>
            <div className="py-4">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full p-2 bg-neutral-800 border border-neutral-700 rounded text-white"
                autoFocus
              />
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <DialogClose asChild>
                <Button
                  variant="outline"
                  className="bg-neutral-800 hover:bg-neutral-700 text-white"
                >
                  Cancel
                </Button>
              </DialogClose>
              <Button
                onClick={handleRename}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Save
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete dialog */}
      <Dialog open={isDeleting} onOpenChange={setIsDeleting}>
        <DialogContent className="bg-neutral-900 text-white border-neutral-700">
          <DialogHeader>
            <DialogTitle>Delete Project</DialogTitle>
          </DialogHeader>
          <p className="py-4">
            Are you sure you want to delete this project? This action cannot be
            undone.
          </p>
          <div className="flex justify-end gap-2 mt-4">
            <DialogClose asChild>
              <Button
                variant="outline"
                className="bg-neutral-800 hover:bg-neutral-700 text-white"
              >
                Cancel
              </Button>
            </DialogClose>
            <DialogClose asChild>
              <Button
                onClick={handleDelete}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                Delete
              </Button>
            </DialogClose>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
