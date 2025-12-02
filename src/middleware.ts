import {
  clerkClient,
  clerkMiddleware,
  createRouteMatcher,
} from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isPublicRoute = createRouteMatcher(["/sign-in(.*)", "/sign-up(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  const { userId, orgId, redirectToSignIn } = await auth();
  const client = await clerkClient();

  if (isPublicRoute(req)) {
    return NextResponse.next();
  }

  if (!userId) {
    return redirectToSignIn();
  }

  if (req.nextUrl.pathname === "/home") {
    return NextResponse.redirect(new URL("/projects", req.url));
  }

  let organizationId = orgId;
  if (!orgId) {
    const { data: organizationMemberships } =
      await client.users.getOrganizationMembershipList({
        userId,
        limit: 1, // Limit to 1 to reduce data transfer
      });
    organizationId = organizationMemberships[0]?.organization.id;
  }

  if (!organizationId) {
    // Get firstName from Clerk user (no backend API call needed)
    let organizationName = "My Workspace";
    try {
      const clerkUser = await client.users.getUser(userId);
      if (clerkUser.firstName) {
        organizationName = `${clerkUser.firstName}'s Workspace`;
      }
    } catch (error) {
      // If we can't fetch Clerk user, use default name
      console.error("Failed to fetch Clerk user for org naming:", error);
    }

    const organization = await client.organizations.createOrganization({
      name: organizationName,
      createdBy: userId,
    });
    organizationId = organization.id;
  }

  if (organizationId) {
    if (req.nextUrl.pathname === "/") {
      return NextResponse.redirect(new URL("/projects", req.url));
    }
    return NextResponse.next();
  } else {
    return NextResponse.redirect(new URL("/create-organization", req.url));
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
