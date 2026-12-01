/**
 * Stand-in for "@clerk/nextjs/server" when accounts are switched off (see
 * client.tsx). Every request is treated as signed out.
 */
import { NextResponse, type NextRequest } from "next/server";

export async function auth() {
  return {
    userId: null as string | null,
    sessionId: null as string | null,
    sessionClaims: null as null | { metadata?: { role?: string } },
    getToken: async () => null,
  };
}

export async function clerkClient(): Promise<any> {
  throw new Error("Accounts are switched off on this deployment (no Clerk keys).");
}

export function createRouteMatcher(patterns: string[]) {
  const tests = patterns.map((pattern) => new RegExp(`^${pattern}$`));
  return (req: NextRequest) => tests.some((test) => test.test(req.nextUrl.pathname));
}

export function clerkMiddleware(_handler?: unknown) {
  return (_req: NextRequest) => NextResponse.next();
}
