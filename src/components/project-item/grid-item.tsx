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
import ConfirmDeleteDialog from "@/components/ui/confirm-delete-dialog";
import { useProjectItemActions } from "./use-project-item-actions";

interface ProjectGridItemProps {
  project: Project;
  onProjectDeleted?: () => void;
  onProjectRenamed?: (updatedProject: Project) => void;
  onProjectDuplicated?: (newProject: Project) => void;
}

export default function ProjectGridItem({
  project,
  onProjectDeleted,
  onProjectRenamed,
  onProjectDuplicated,
}: Readonly<ProjectGridItemProps>) {
  const {
    actionsOpen,
    setActionsOpen,
    isRenaming,
    setIsRenaming,
    showDeleteDialog,
    setShowDeleteDialog,
    name,
    newName,
    setNewName,
    handleDelete,
    handleRename,
    handleDuplicate,
    isDuplicating,
  } = useProjectItemActions({
    project,
    onProjectDeleted,
    onProjectRenamed,
    onProjectDuplicated,
  });

  return (
    <>
      <div className="group flex flex-col relative">
        <Link
          className="flex-1"
          href="/projects/[id]"
          as={`/projects/${project.id}`}
        >
          <div className="p-4 bg-neutral-800 rounded-md text-white flex items-start justify-between group-hover:bg-neutral-700 transition-colors">
            <div className="w-full">
              <h2 className="font-semibold truncate max-w-[90%] text-base group-hover:text-white/90">
                {name}
              </h2>
              <p className="text-[12px] mt-1 text-neutral-400">
                {formatDate(project?.created_time)}
              </p>
            </div>
          </div>
        </Link>

        <div className="absolute top-1/2 -translate-y-1/2 right-2">
          <DropdownMenu open={actionsOpen} onOpenChange={setActionsOpen}>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="p-2 hover:bg-neutral-900"
              >
                <Icon
                  icon="heroicons:ellipsis-vertical"
                  className="w-5 h-5 text-white"
                />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-neutral-800 text-white border-neutral-700">
              <DropdownMenuItem
                className="cursor-pointer hover:bg-neutral-700 focus:bg-neutral-700"
                onClick={() => {
                  setIsRenaming(true);
                  setActionsOpen(false);
                }}
              >
                <Icon icon="heroicons:pencil" className="w-4 h-4 mr-2" />
                Rename
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer hover:bg-neutral-700 focus:bg-neutral-700"
                disabled={isDuplicating}
                onClick={() => {
                  setShowDeleteDialog(false);
                  setIsRenaming(false);
                  setActionsOpen(false);
                  handleDuplicate();
                }}
              >
                <Icon
                  icon="heroicons:document-duplicate"
                  className="w-4 h-4 mr-2"
                />
                {isDuplicating ? "Duplicating..." : "Duplicate"}
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer text-red-400 hover:bg-neutral-700 focus:bg-neutral-700"
                onClick={() => {
                  setShowDeleteDialog(true);
                  setActionsOpen(false);
                }}
              >
                <Icon icon="heroicons:trash" className="w-4 h-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <ConfirmDeleteDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        title="Delete Project"
        description={`Are you sure you want to delete ${project.name}? This action cannot be undone.`}
        onConfirm={handleDelete}
      />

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
    </>
  );
}
