"use client";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

import {
  UploadCloud,
  Video,
  Sparkles,
  SearchIcon,
  Smartphone,
} from "lucide-react";
import projectsService from "@/services/projects.service";
import { useUser } from "@clerk/nextjs";
import CopyLinkButton from "@/components/copy-link-button";
import { usePostHogTracking } from "@/context/posthog.context";
import {
  useCallback,
  useRef,
  useState,
  type DragEvent,
  useEffect,
} from "react";
import { Icon } from "@iconify/react";
import { Album } from "@/types/album";
import foldersService from "@/services/folders.service";
import { NEXT_PUBLIC_DROPBOX_APP_KEY } from "@/app/api/config/config";
import DropboxChooser from "react-dropbox-chooser";
import { FileData } from "@/types/fileUploader";
import FileUploader from "@/components/file-uploader/fileUploader";
import { useUploadContext } from "@/context/upload.context";

interface ProjectsPageProps {
  organizationId: string;
}

const learningArticles = [
  {
    title: "Getting Started with Clik",
    description:
      "Learn the basics of creating your first project and uploading footage",
    icon: Video,
    href: "https://www.clik.vision/creating-your-first-project",
  },
  {
    title: "Edit by Conversation",
    description:
      "Discover how to leverage AI to speed up your editing workflow",
    icon: Sparkles,
    href: "https://www.clik.vision/edit-by-conversation",
  },
  {
    title: "Search your Footage",
    description:
      "Find missing footage in seconds based on visuals or dialogue in your footage",
    icon: SearchIcon,
    href: "https://www.clik.vision/add-clips-via-search",
  },
  {
    title: "Export your Video",
    description:
      "Export an mp4 of your video to post to social media or finish editing in your favorite video editor",
    icon: UploadCloud,
    href: "https://www.clik.vision/export-an-mp4",
  },
  {
    title: "Uploading from Mobile",
    description: "Learn how to upload footage from your mobile device",
    icon: Smartphone,
    href: "https://www.clik.vision/mobile-upload",
  },
];

const ALLOWED_CONTENT_TYPES = [
  "video/mp4",
  "video/x-msvideo",
  "video/quicktime",
  "video/mpeg",
  "video/webm",
  "video/ogg",
  "video/x-matroska",
  "video/mov",
  "video/heic",
  "video/hevc",
];

const ProjectsEmptyContent = ({ organizationId }: ProjectsPageProps) => {
  const { user } = useUser();
  const router = useRouter();
  const { trackProjectCreated } = usePostHogTracking();
  const { uploads } = useUploadContext();

  const [isDragging, setIsDragging] = useState(false);
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [projectFolder, setProjectFolder] = useState<Album | null>(null);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [pendingDropboxFiles, setPendingDropboxFiles] = useState<FileData[]>(
    [],
  );
  const [shouldOpenGoogleDrive, setShouldOpenGoogleDrive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fileUploaderRef = useRef<{
    uploadFile: (file: File) => Promise<void>;
    handleGoogleDriveUpload: () => Promise<void>;
    handleDropBoxUpload: (files: FileData[]) => Promise<void>;
  } | null>(null);
  const projectIdRef = useRef<number | null>(null);
  const hasNavigatedRef = useRef(false);

  const createProjectAndGetFolder = useCallback(async (): Promise<{
    projectId: number;
    folder: Album;
  } | null> => {
    // If we already created a project, return cached info
    if (projectIdRef.current && projectFolder) {
      return { projectId: projectIdRef.current, folder: projectFolder };
    }

    setIsCreatingProject(true);
    try {
      const project = await projectsService.createProject({
        name: `${user?.firstName ?? "User"}'s Project`,
        organization_id: organizationId,
      });

      if (!project) {
        console.error("Failed to create project");
        return null;
      }

      trackProjectCreated(project.id, project.name);
      projectIdRef.current = project.id;

      const folder = await foldersService.getFolderById(project.folder_id);
      if (!folder) {
        console.error("Failed to get project folder");
        return null;
      }

      setProjectFolder(folder);
      return { projectId: project.id, folder };
    } catch (error) {
      console.error("Failed to create project:", error);
      return null;
    } finally {
      setIsCreatingProject(false);
    }
  }, [user?.firstName, organizationId, trackProjectCreated, projectFolder]);

  const navigateToProject = useCallback(
    (projectId: number) => {
      router.refresh();
      router.push(`/projects/${projectId}`);
    },
    [router],
  );

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = event.target.files;
    if (!files || files.length === 0) {
      console.error("No files selected");
      return;
    }

    const projectInfo = await createProjectAndGetFolder();
    if (!projectInfo) {
      console.error("Failed to create project");
      return;
    }

    // Queue files for upload once FileUploader is ready
    setPendingFiles(Array.from(files));

    event.target.value = "";
  };

  const handleClick = () => {
    fileInputRef?.current?.click();
  };

  const handleDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    async (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);

      const files = Array.from(e.dataTransfer.files);
      if (files.length === 0) return;

      const projectInfo = await createProjectAndGetFolder();
      if (!projectInfo) return;

      // Queue files for upload once FileUploader is ready
      setPendingFiles(files);
    },
    [createProjectAndGetFolder],
  );

  const handleGoogleDriveUpload = async () => {
    const projectInfo = await createProjectAndGetFolder();
    if (!projectInfo) return;

    // Queue Google Drive picker to open once FileUploader is ready
    setShouldOpenGoogleDrive(true);
  };

  const handleDropBoxUpload = async (files: FileData[]) => {
    if (!files || files.length === 0) return;

    const projectInfo = await createProjectAndGetFolder();
    if (!projectInfo) return;

    // Queue Dropbox files for upload once FileUploader is ready
    setPendingDropboxFiles(files);
  };

  useEffect(() => {
    const uploadPendingFiles = async () => {
      if (pendingFiles.length > 0 && fileUploaderRef.current) {
        for (const file of pendingFiles) {
          await fileUploaderRef.current.uploadFile(file);
        }
        setPendingFiles([]);
      }
    };

    uploadPendingFiles();
  }, [pendingFiles, projectFolder]);

  useEffect(() => {
    const uploadDropboxFiles = async () => {
      if (pendingDropboxFiles.length > 0 && fileUploaderRef.current) {
        await fileUploaderRef.current.handleDropBoxUpload(pendingDropboxFiles);
        setPendingDropboxFiles([]);
      }
    };

    uploadDropboxFiles();
  }, [pendingDropboxFiles, projectFolder]);

  useEffect(() => {
    const openGoogleDrivePicker = async () => {
      if (shouldOpenGoogleDrive && fileUploaderRef.current) {
        await fileUploaderRef.current.handleGoogleDriveUpload();
        setShouldOpenGoogleDrive(false);
      }
    };

    openGoogleDrivePicker();
  }, [shouldOpenGoogleDrive, projectFolder]);

  // Navigate to project once uploads start
  useEffect(() => {
    if (
      projectIdRef.current &&
      uploads.length > 0 &&
      !hasNavigatedRef.current
    ) {
      const projectUploads = uploads.filter(
        (upload) => upload.projectId === projectIdRef.current,
      );

      if (projectUploads.length > 0) {
        hasNavigatedRef.current = true;
        navigateToProject(projectIdRef.current);
      }
    }
  }, [uploads, navigateToProject]);

  return (
    <main className="flex flex-col items-center px-8 py-6 overflow-y-auto w-full auth-backGround !min-h-0 !h-[calc(100vh-40px)] lg:!h-screen gap-4 lg:gap-8">
      {/* Top Section */}
      <div className="flex flex-col items-center lg:justify-center gap-4 lg:gap-8 w-full max-w-2xl">
        <div className="text-center space-y-4">
          <h1 className="text-2xl lg:text-4xl font-bold text-white mb-2">
            Time to create more
          </h1>
          <p className="text-neutral-400 text-center">
            Once your footage is uploaded our AI will generate you a video draft
            in seconds.
          </p>
        </div>

        {/* Upload Area */}
        <div className="w-full max-w-xl">
          <div
            role="region"
            aria-label="File upload area"
            className={`w-full flex flex-col items-center justify-center 
              border-2 border-dashed ${isDragging ? "border-green-500 bg-green-500/10" : "border-neutral-500 bg-neutral-900/50"} 
              rounded-lg p-8 transition-all duration-300`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <Icon
              icon="bi:cloud-upload"
              className={`${isDragging ? "text-green-300" : "text-neutral-300"} size-16 mb-4`}
              aria-hidden="true"
            />
            <p className="text-lg text-white mb-2 font-medium">
              {isCreatingProject
                ? "Creating project..."
                : "Drag and drop files here"}
            </p>
            <p className="text-sm text-neutral-400 mb-6">or</p>

            {/* Upload Files Button */}
            <Button
              onClick={handleClick}
              disabled={isCreatingProject}
              className="w-full max-w-xs bg-white text-black hover:bg-neutral-200 mb-4"
            >
              <Icon icon="mynaui:file" className="mr-2 text-lg" />
              Upload Files
            </Button>

            {/* Cloud Storage Options */}
            <div className="flex gap-3 w-full max-w-xs">
              <Button
                onClick={handleGoogleDriveUpload}
                disabled={isCreatingProject}
                variant="outline"
                className="flex-1 border-neutral-600 text-white hover:bg-neutral-800"
              >
                <Icon icon="logos:google-drive" className="mr-2 text-lg" />
                Google Drive
              </Button>
              <Button
                disabled={isCreatingProject}
                variant="outline"
                className="flex-1 border-neutral-600 text-white hover:bg-neutral-800"
              >
                <DropboxChooser
                  appKey={NEXT_PUBLIC_DROPBOX_APP_KEY}
                  success={handleDropBoxUpload}
                  linkType="direct"
                  cancel={() => console.log("Picker closed without selection")}
                  multiselect={true}
                  extensions={[".mp4", ".mov", ".avi"]}
                >
                  <div className="flex items-center gap-2">
                    <Icon icon="logos:dropbox" className="text-lg" />
                    Dropbox
                  </div>
                </DropboxChooser>
              </Button>
            </div>
          </div>
        </div>

        <div className="flex lg:hidden items-center justify-center w-full">
          <span className="border-t border-neutral-500 w-full"></span>
          <span className="mx-2 text-neutral-500">or</span>
          <span className="border-t border-neutral-500 w-full"></span>
        </div>
        <CopyLinkButton />

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          style={{ display: "none" }}
          onChange={handleFileChange}
          multiple={true}
          accept={ALLOWED_CONTENT_TYPES.join(", ")}
        />

        {/* Hidden FileUploader component for managing uploads */}
        {projectFolder && projectIdRef.current && (
          <div style={{ display: "none" }}>
            <FileUploader
              ref={fileUploaderRef}
              folder={projectFolder}
              projectId={projectIdRef.current}
              onUpload={() => {}}
              simpleUploader={true}
            />
          </div>
        )}
      </div>

      {/* Separator */}
      <div className="w-full max-w-4xl border-t border-neutral-700 my-4" />

      {/* Learning Resources Section */}
      <div className="w-full max-w-6xl pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {learningArticles.map((article) => {
            const Icon = article.icon;
            return (
              <a
                key={article.title}
                href={article.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group bg-neutral-900/50 border border-neutral-800 rounded-lg p-6 hover:border-neutral-600 hover:bg-neutral-900/70 transition-all"
              >
                <div className="flex flex-col gap-3">
                  <div className="w-10 h-10 rounded-lg bg-neutral-800 flex items-center justify-center group-hover:bg-neutral-700 transition-colors">
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-white font-medium text-sm mb-1 group-hover:text-neutral-100">
                      {article.title}
                    </h3>
                    <p className="text-neutral-400 text-xs leading-relaxed">
                      {article.description}
                    </p>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </main>
  );
};

export default ProjectsEmptyContent;
