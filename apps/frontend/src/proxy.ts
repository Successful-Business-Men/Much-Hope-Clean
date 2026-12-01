import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import type { UserRole } from "lib/roles.types";

const isPublicRoute = createRouteMatcher([
  "/",
  "/auth/login(.*)",
  "/auth/signup(.*)",
  "/forgot-password(.*)",
  "/reset-password(.*)",
  "/About",
  "/ContactUs",
  "/about",
  "/contact",
  "/get-involved",
  "/events",
  "/site/(.*)",
  "/Donate",
  "/api/donations(.*)",
  "/Events(.*)",
  "/api/events(.*)",
  "/api/contact",
  "/demo",
  "/demo-dashboard",
]);

const isAuthRoute = createRouteMatcher(["/sign-in(.*)", "/sign-up(.*)", "/auth/login(.*)", "/auth/signup(.*)"]);

const isAdminRoute = createRouteMatcher(["/admin(.*)"]);
const isProtectedApiRoute = createRouteMatcher(["/api/admin/promote(.*)", "/api/admin/demote(.*)"]);

/*
 * Accounts need the Clerk keys. A deployment without them (see next.config.js)
 * serves the public pages only, and sends account pages back to the home page.
 */
const accountsEnabled = Boolean(process.env.NEXT_PUBLIC_ACCOUNTS_ENABLED);

const isAccountPage = createRouteMatcher([
  "/auth(.*)",
  "/admin(.*)",
  "/Profile(.*)",
  "/forgot-password(.*)",
  "/reset-password(.*)",
  "/signout(.*)",
  "/unauthorized(.*)",
]);

function withoutAccounts(req: NextRequest, _event: NextFetchEvent) {
  if (isAccountPage(req)) return NextResponse.redirect(new URL("/", req.url));
  return NextResponse.next();
}

const withClerk = clerkMiddleware(async (auth, req) => {
  const { userId, sessionClaims } = await auth();
  const role = (sessionClaims?.metadata?.role as UserRole | undefined) ?? "user";

  // Not signed in
  if (!userId) {
    if (isPublicRoute(req) || isAuthRoute(req)) return NextResponse.next();
    const signInUrl = new URL("/auth/login", req.url);
    signInUrl.searchParams.set("redirect_url", req.url);
    return NextResponse.redirect(signInUrl);
  }

  // Signed in — redirect away from sign-in/sign-up
  if (isAuthRoute(req)) {
    const home = role === "admin" || role === "mainadmin" ? "/admin" : "/";
    return NextResponse.redirect(new URL(home, req.url));
  }

  // Block /admin routes unless admin or mainadmin
  if (isAdminRoute(req)) {
    if (role !== "admin" && role !== "mainadmin") {
      return NextResponse.redirect(new URL("/unauthorized", req.url));
    }
  }

  // Block promote/demote API routes unless mainadmin
  if (isProtectedApiRoute(req)) {
    if (role !== "mainadmin") {
      return NextResponse.json({ error: "Forbidden: only the main admin can perform this action." }, { status: 403 });
    }
  }

  return NextResponse.next();
});

// Last year's page addresses, sent to the redesigned pages. Matched here with
// exact letter case, because redirects in next.config.js ignore case and
// "/About" would loop with "/about".
const movedPages: Record<string, string> = {
  "/About": "/about",
  "/ContactUs": "/contact",
};

const handler = accountsEnabled ? withClerk : withoutAccounts;

export default function proxy(req: NextRequest, event: NextFetchEvent) {
  const moved = movedPages[req.nextUrl.pathname];
  if (moved) return NextResponse.redirect(new URL(moved, req.url));
  return handler(req, event);
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
