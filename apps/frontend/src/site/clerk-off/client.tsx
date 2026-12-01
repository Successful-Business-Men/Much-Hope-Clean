"use client";

/**
 * Stand-in for "@clerk/nextjs" on deployments that have no Clerk keys.
 *
 * next.config.js swaps this in when NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY is not
 * set, so the site builds and runs with accounts switched off: everyone is a
 * signed-out visitor, and nothing here talks to Clerk.
 */
import type { ReactNode } from "react";

export function ClerkProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

const signedOutAuth = {
  isLoaded: true,
  isSignedIn: false,
  userId: null,
  sessionId: null,
  sessionClaims: null as null | { metadata?: { role?: string } },
  getToken: async () => null,
  signOut: async () => {},
};

export function useAuth() {
  return signedOutAuth;
}

const signedOutUser = { isLoaded: true, isSignedIn: false, user: null as any };

export function useUser() {
  return signedOutUser;
}

const clerk = {
  loaded: true,
  user: null as any,
  session: null as any,
  signOut: async (..._args: unknown[]) => {},
  setActive: async (..._args: unknown[]) => {},
  openSignIn: () => {},
  openSignUp: () => {},
};

export function useClerk() {
  return clerk;
}
