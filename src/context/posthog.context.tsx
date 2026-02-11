"use client";

import { useEffect, useRef } from "react";
import { useOrganization, useUser } from "@clerk/nextjs";
import posthog from "posthog-js";
import { PostHogProvider as PHProvider, usePostHog } from "posthog-js/react";

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoaded } = useUser();
  const { organization } = useOrganization();
  const hasTrackedAuth = useRef(false);

  useEffect(() => {
    posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY as string, {
      api_host:
        process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
      person_profiles: "identified_only",
      defaults: "2025-05-24",
    });
  }, []);

  useEffect(() => {
    if (isLoaded) {
      if (user) {
        // Identify the user with PostHog
        posthog.identify(user.id, {
          email: user.primaryEmailAddress?.emailAddress,
          name: user.fullName,
          username: user.username,
          firstName: user.firstName,
          lastName: user.lastName,
        });

        // Associate user with their organization group
        if (organization) {
          posthog.group("organization", organization.id, {
            name: organization.name,
            created_at: organization.createdAt,
            member_count: organization.membersCount,
          });
        }

        // Track login/signup event (only once per session)
        if (!hasTrackedAuth.current) {
          posthog.capture("user_authenticated", {
            user_id: user.id,
            email: user.primaryEmailAddress?.emailAddress,
            created_at: user.createdAt,
          });
          hasTrackedAuth.current = true;
        }
      } else {
        // Reset PostHog when user logs out
        posthog.reset();
        hasTrackedAuth.current = false;
      }
    }
  }, [user, isLoaded, organization]);

  return <PHProvider client={posthog}>{children}</PHProvider>;
}

// Custom hook to track PostHog events
export const usePostHogTracking = () => {
  const posthog = usePostHog();

  const trackProjectCreated = (projectId: number, projectName: string) => {
    posthog.capture("project_created", {
      project_id: projectId,
      project_name: projectName,
    });
  };

  const trackContentUploadStarted = (
    fileName: string,
    fileType: string,
    fileSize: number,
    projectId?: number,
  ) => {
    posthog.capture("content_upload_started", {
      file_name: fileName,
      file_type: fileType,
      file_size: fileSize,
      ...(projectId && { project_id: projectId }),
    });
  };

  const trackContentUploaded = (
    fileName: string,
    fileType: string,
    fileSize: number,
    projectId?: number,
  ) => {
    posthog.capture("content_uploaded", {
      file_name: fileName,
      file_type: fileType,
      file_size: fileSize,
      ...(projectId && { project_id: projectId }),
    });
  };

  const trackPromptSent = (projectId: number, conversationId: string) => {
    posthog.capture("prompt_sent", {
      project_id: projectId,
      conversation_id: conversationId,
    });
  };

  const trackExportStarted = (
    exportType: string,
    projectName: string,
    projectId: number,
  ) => {
    posthog.capture("export_started", {
      export_type: exportType,
      project_name: projectName,
      project_id: projectId,
    });
  };

  const trackExportCompleted = (
    exportType: string,
    projectId?: number,
    duration?: number,
  ) => {
    posthog.capture("export_completed", {
      export_type: exportType,
      ...(projectId && { project_id: projectId }),
      ...(duration && { duration: duration }),
    });
  };

  return {
    trackProjectCreated,
    trackContentUploadStarted,
    trackContentUploaded,
    trackPromptSent,
    trackExportStarted,
    trackExportCompleted,
  };
};
