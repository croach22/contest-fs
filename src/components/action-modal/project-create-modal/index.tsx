import React from "react";
import ActionModal from "..";
import { toast } from "@/hooks/use-toast";
import projectsService from "@/services/projects.service";
import { Project } from "@/types/project";
import { usePostHogTracking } from "@/context/posthog.context";

interface ProjectCreateModalProps {
  organizationId: string;
  onSubmit: (project: Project) => void;
}

const ProjectCreateModal = ({
  organizationId,
  onSubmit,
}: ProjectCreateModalProps) => {
  const { trackProjectCreated } = usePostHogTracking()

  const handleSubmit = async (name: string) => {
    const data = await projectsService.createProject({
      name: name,
      organization_id: organizationId,
    });
    if (!data) return;
    
    trackProjectCreated(data.id, data.name)
    
    toast({
      title: "Success",
      description: "Created project successfully",
    });
    onSubmit(data);
  };

  return (
    <ActionModal
      title="Create New Project"
      triggerText="Create New Project"
      placeholder="Project Name"
      handleSubmit={handleSubmit}
      creating
      className={"border border-white pl-2 pr-4"}
    />
  );
};

export default ProjectCreateModal;
