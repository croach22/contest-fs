'use client';
import ProjectCreateModal from '@/components/action-modal/project-create-modal';
import ProjectGridItem from '@/components/project-item/grid-item';
import { getLastActiveOrganizationDetails } from '@/lib/utils';
import { Project } from '@/types/project';
import { useSession } from '@clerk/nextjs';
import { useState } from 'react';

interface ProjectsPageProps {
  projects: Project[];
}

const ProjectsPageClient = ({ projects: initialProjects }: ProjectsPageProps) => {
  const [projects, setProjects] = useState(initialProjects);
  const { session } = useSession();
  const { id: organizationId } = getLastActiveOrganizationDetails(
    session?.user.organizationMemberships,
    session?.lastActiveOrganizationId,
  );
  return (
    <main className={`flex flex-col px-8 py-6 h-screen overflow-y-auto w-full bg-black main-content}`}>
      <div className="flex justify-between items-center mb-9">
        <div className='flex gap-4 items-center'>
          <h1 className="text-white lg:text-2xl text-2xl font-medium flex gap-4 items-center">
            My Projects
            <div className="text-base text-[#868686]">

              {`${projects.length ?? 0} total ${(projects).length < 2 ? "item" : "items"}`}
            </div>
          </h1>
        </div>
        <div className="relative flex w-max items-center gap-2">
          <ProjectCreateModal organizationId={organizationId} onSubmit={(project) => setProjects([...projects, project])} />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4 lg:grid-cols-5">
        {projects.map((project) => (
          <ProjectGridItem key={project.id} project={project} />
        ))}
      </div>
    </main>
  );
};

export default ProjectsPageClient;
