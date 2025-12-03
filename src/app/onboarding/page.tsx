"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import usersService from "@/services/users.service";
import apiService from "@/services/api.service";
import { useAuth, useUser } from "@clerk/nextjs";
import { usePostHog } from "posthog-js/react";
import ClikLogo from "@/components/icon/clicklogo";

const SELF_DESCRIPTION_OPTIONS = [
  { slug: "hobbyist", label: "Hobbyist - making videos for fun" },
  { slug: "content_creator", label: "Content Creator - content is my job" },
  {
    slug: "video_editor",
    label: "Video Editor - I edit videos for other people",
  },
  {
    slug: "agency",
    label: "Agency - I work at a company that offers editing as a service",
  },
  { slug: "other", label: "Other" },
];

const CONTENT_VERTICAL_OPTIONS = [
  { slug: "cooking", label: "Cooking" },
  { slug: "lifestyle", label: "Lifestyle" },
  { slug: "vlog", label: "Vlog" },
  { slug: "talking_head", label: "Talking Head" },
  { slug: "other", label: "Other" },
];

const REFERRAL_SOURCE_OPTIONS = [
  { slug: "instagram", label: "Instagram" },
  { slug: "facebook", label: "Facebook" },
  { slug: "youtube", label: "Youtube" },
  { slug: "from_a_friend", label: "From a friend" },
  { slug: "other", label: "Other" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { getToken } = useAuth();
  const { user } = useUser();
  const posthog = usePostHog();
  const [selfDescription, setSelfDescription] = useState<string>("");
  const [creatorVertical, setCreatorVertical] = useState<string[]>([]);
  const [referralSource, setReferralSource] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkUserOnboarding = async () => {
      try {
        const token = await getToken({ template: "ClikJWT" });
        if (token) {
          await apiService.setAuthToken(token);
        }

        const backendUser = await usersService.getUser();
        if (backendUser?.self_description) {
          router.push("/projects");
          router.refresh();
        }
      } catch (error) {
        console.error("Failed to check user onboarding status:", error);
      } finally {
        setIsChecking(false);
      }
    };

    checkUserOnboarding();
  }, [getToken, router]);

  const handleCreatorVerticalChange = (option: string, checked: boolean) => {
    if (checked) {
      setCreatorVertical([...creatorVertical, option]);
    } else {
      setCreatorVertical(creatorVertical.filter((item) => item !== option));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selfDescription || creatorVertical.length === 0 || !referralSource) {
      return;
    }

    setIsSubmitting(true);

    try {
      const token = await getToken({ template: "ClikJWT" });
      if (token) {
        await apiService.setAuthToken(token);
      }

      const backendUser = await usersService.getUser();
      if (backendUser?.id) {
        await usersService.updateUser({
          self_description: selfDescription,
          creator_vertical: creatorVertical.join(", "),
          referral_source: referralSource,
        });

        if (user && posthog) {
          posthog.identify(user.id, {
            self_description: selfDescription,
            creator_vertical: creatorVertical.join(", "),
            referral_source: referralSource,
          });

          posthog.capture("onboarding_completed", {
            self_description: selfDescription,
            creator_vertical: creatorVertical.join(", "),
            referral_source: referralSource,
          });
        }

        router.push("/projects");
        router.refresh();
      }
    } catch (error) {
      console.error("Failed to save onboarding data:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isChecking) {
    return (
      <div className="flex items-center justify-center min-h-screen auth-backGround p-8">
        <div className="w-full max-w-2xl">
          <div className="flex justify-center mb-8">
            <ClikLogo className="w-28 h-fit" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen auth-backGround p-8">
      <div className="w-full max-w-2xl">
        <div className="flex justify-center mb-8">
          <ClikLogo className="w-28 h-fit" />
        </div>

        <div className="bg-neutral-900 rounded-lg p-8 border border-neutral-800">
          <h1 className="text-3xl font-bold text-white mb-2">
            Welcome to Clik!
          </h1>
          <p className="text-neutral-400 mb-8">
            Help us tailor Clik to your videos.
          </p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="selfDescription" className="text-white">
                How would you describe yourself?
              </Label>
              <Select
                value={selfDescription}
                onValueChange={setSelfDescription}
                required
              >
                <SelectTrigger
                  id="selfDescription"
                  className="bg-neutral-800 border-neutral-700 text-white data-[placeholder]:text-white"
                >
                  <SelectValue placeholder="Select an option..." />
                </SelectTrigger>
                <SelectContent className="bg-neutral-800 border-neutral-700 text-white">
                  {SELF_DESCRIPTION_OPTIONS.map((option) => (
                    <SelectItem
                      key={option.slug}
                      value={option.slug}
                      className="focus:bg-neutral-700 focus:text-white"
                    >
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="referralSource" className="text-white">
                How did you hear about us?
              </Label>
              <Select
                value={referralSource}
                onValueChange={setReferralSource}
                required
              >
                <SelectTrigger
                  id="referralSource"
                  className="bg-neutral-800 border-neutral-700 text-white data-[placeholder]:text-white"
                >
                  <SelectValue placeholder="Select an option..." />
                </SelectTrigger>
                <SelectContent className="bg-neutral-800 border-neutral-700 text-white">
                  {REFERRAL_SOURCE_OPTIONS.map((option) => (
                    <SelectItem
                      key={option.slug}
                      value={option.slug}
                      className="focus:bg-neutral-700 focus:text-white"
                    >
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <Label className="text-white">
                What kind of videos do you create? (Select all that apply)
              </Label>
              <div className="space-y-2">
                {CONTENT_VERTICAL_OPTIONS.map((option) => (
                  <div
                    key={option.slug}
                    className="flex items-center space-x-2 cursor-pointer"
                    onClick={() =>
                      handleCreatorVerticalChange(
                        option.slug,
                        !creatorVertical.includes(option.slug),
                      )
                    }
                  >
                    <input
                      type="checkbox"
                      id={`creatorVertical-${option.slug}`}
                      checked={creatorVertical.includes(option.slug)}
                      onChange={(e) =>
                        handleCreatorVerticalChange(
                          option.slug,
                          e.target.checked,
                        )
                      }
                      className="w-4 h-4 rounded border-neutral-600 bg-neutral-800 text-white focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-neutral-900 cursor-pointer"
                    />
                    <Label
                      htmlFor={`creatorVertical-${option.slug}`}
                      className="text-white cursor-pointer"
                    >
                      {option.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            <Button
              type="submit"
              disabled={
                isSubmitting ||
                !selfDescription ||
                creatorVertical.length === 0 ||
                !referralSource
              }
              className="w-full bg-white text-black hover:bg-neutral-200 rounded-full"
            >
              {isSubmitting ? "Saving..." : "Continue"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
