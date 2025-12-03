import { redirect } from "next/navigation";
import usersService from "@/services/users.service";

export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let backendUser;
  try {
    backendUser = await usersService.getUser();
  } catch (error) {
    console.error("Failed to fetch backend user:", error);
    return <>{children}</>;
  }

  if (backendUser && !backendUser.self_description) {
    redirect("/onboarding");
  }

  return <>{children}</>;
}
