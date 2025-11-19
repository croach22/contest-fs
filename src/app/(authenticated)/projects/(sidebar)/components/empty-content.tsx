"use client";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

import ClikLogo from "@/components/icon/clicklogo";
import { UploadCloud } from "lucide-react";
import Image from "next/image";
import projectsService from "@/services/projects.service";
import { useUser } from "@clerk/nextjs";
import CopyLinkButton from "@/components/copy-link-button";
import { usePostHogTracking } from "@/context/posthog.context";

interface ProjectsPageProps {
  organizationId: string;
}

const ProjectsEmptyContent = ({ organizationId }: ProjectsPageProps) => {
  const { user } = useUser();
  const router = useRouter();
  const { trackProjectCreated } = usePostHogTracking()

  const handleCreateProject = async () => {
    const project = await projectsService.createProject({
      name: `${user?.firstName ?? "User"}'s Project`,
      organization_id: organizationId,
    });
    if (!project) return;
    
    trackProjectCreated(project.id, project.name)
    
    router.refresh();
    router.push(`/projects/${project.id}`);
  };

  return (
    <main className="flex flex-col items-center lg:justify-center px-8 py-6 overflow-y-auto w-full auth-backGround !min-h-0 !h-[calc(100vh-40px)] lg:!h-screen gap-4 lg:gap-8">
      <ClikLogo className="w-28 lg:w-60 h-fit lg:mt-16" />
      <div className="text-center space-y-4">
        <h1 className="text-2xl lg:text-4xl font-bold text-white mb-2">
          Time to create more
        </h1>
        <p className="text-neutral-400 text-center">
          Once your footage is uploaded our AI will generate you a video draft
          in seconds.
        </p>
      </div>
      <Button
        className="bg-black border border-white rounded-full hover:bg-neutral-800 text-white"
        onClick={handleCreateProject}
      >
        <UploadCloud className="mr-2" />
        Upload footage
      </Button>
      {/* add separator with or in between */}
      <div className="flex lg:hidden items-center justify-center w-full">
        <span className="border-t border-neutral-500 w-full"></span>
        <span className="mx-2 text-neutral-500">or</span>
        <span className="border-t border-neutral-500 w-full"></span>
      </div>
      <CopyLinkButton />
      <Image
        src="/images/empty-projects.png"
        alt="Empty Projects"
        width={400}
        height={300}
        className="-ml-16 flex lg:hidden"
      />
    </main>
  );
};

export default ProjectsEmptyContent;
