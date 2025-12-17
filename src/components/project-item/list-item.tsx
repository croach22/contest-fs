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

interface ProjectListItemProps {
  project: Project;
  onProjectDeleted?: () => void;
  onProjectRenamed?: (updatedProject: Project) => void;
  onProjectDuplicated?: (newProject: Project) => void;
}

export default function ProjectListItem({
  project,
  onProjectDeleted,
  onProjectRenamed,
  onProjectDuplicated,
}: Readonly<ProjectListItemProps>) {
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
    <div className="group flex items-center rounded-md w-full bg-neutral-800 hover:bg-neutral-700 transition-colors">
      <Link
        href="/projects/[id]"
        as={`/projects/${project.id}`}
        className="flex-1 grid grid-cols-12 gap-4 px-6 py-4"
      >
        <div className="col-span-7 lg:col-span-4">
          <h2 className="font-medium text-white text-sm group-hover:text-white/90">
            {name}
          </h2>
        </div>
        <div className="col-span-3">
          <p className="text-sm text-neutral-300">
            {formatDate(project?.created_time)}
          </p>
        </div>
        <div className="hidden lg:flex lg:col-span-3">
          <p className="text-sm text-neutral-300">
            {formatDate(project?.modified_time)}
          </p>
        </div>
        <div className="col-span-2 flex justify-end">
          <DropdownMenu open={actionsOpen} onOpenChange={setActionsOpen}>
            <DropdownMenuTrigger
              asChild
              className="rounded-full hover:bg-neutral-700 text-white focus:outline-none"
              onClick={(e) => {
                e.stopPropagation();
              }}
            >
              <Icon icon="heroicons:ellipsis-vertical" className="size-5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className="bg-neutral-800 text-white border-neutral-700"
              onClick={(e) => {
                e.stopPropagation();
              }}
            >
              <DropdownMenuItem
                className="cursor-pointer hover:bg-neutral-700 focus:bg-neutral-700"
                onClick={() => {
                  setActionsOpen(false);
                  setIsRenaming(true);
                }}
              >
                <Icon icon="heroicons:pencil" className="w-4 h-4 mr-2" />
                Rename
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer hover:bg-neutral-700 focus:bg-neutral-700"
                disabled={isDuplicating}
                onClick={() => {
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
                  setActionsOpen(false);
                  setShowDeleteDialog(true);
                }}
              >
                <Icon icon="heroicons:trash" className="w-4 h-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </Link>

      {/* Rename dialog */}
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

      {/* Delete dialog */}
      <ConfirmDeleteDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        title="Delete Project"
        description={`Are you sure you want to delete ${project.name}? This action cannot be undone.`}
        onConfirm={handleDelete}
      />
    </div>
  );
}
