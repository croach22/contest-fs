import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import usersService from "@/services/users.service";
import apiService from "@/services/api.service";

export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let backendUser;
  try {
    const { getToken } = await auth();
    const token = await getToken({ template: "ClikJWT" });
    if (token) {
      await apiService.setAuthToken(token);
    }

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
