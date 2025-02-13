import React from "react";
import ActionModal from '..';
import { toast } from '@/hooks/use-toast';
import projectsService from '@/services/projects.service';

interface ProjectCreateModalProps {
  organizationId: string;
}

const ProjectCreateModal = ({
  organizationId,
}: ProjectCreateModalProps) => {

  const handleSubmit = async (name: string) => {
    await projectsService.createProject({ name: name, organization_id: organizationId });
    toast({
      title: 'Success',
      description: 'Created project successfully',
    });
    console.log('Project created successfully');
    
  }

  return (
    <ActionModal title='Create new project' triggerText='Create Project' placeholder='Project Name' handleSubmit={handleSubmit} />
  );
};

export default ProjectCreateModal;