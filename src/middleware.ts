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
    const organization = await client.organizations.createOrganization({
      name: "My Workspace",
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
    console.log(
      organizationId,
      "No organization found, redirecting to create organization",
    );

    return NextResponse.redirect(new URL("/create-organization", req.url));
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
