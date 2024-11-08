import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

const isPublicRoute = createRouteMatcher(["/sign-in(.*)", "/sign-up(.*)"]);

export default clerkMiddleware(async (auth, request) => {
  if (!isPublicRoute(request)) {
    await auth.protect();
  }
});

export function middleware(request: NextRequest) {
  const sessionCookie = request.cookies.get("__session");
  const value = sessionCookie?.value;

  if (request.nextUrl.pathname === "/" && value) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  } 

  if (request.nextUrl.pathname === "/" && !value) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  } 
  if (request.nextUrl.pathname === "/dashboard" && !value) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  } 
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};