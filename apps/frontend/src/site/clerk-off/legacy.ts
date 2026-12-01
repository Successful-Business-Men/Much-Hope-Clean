"use client";

/** Stand-in for "@clerk/nextjs/legacy" when accounts are switched off. */
export function useSignIn() {
  return { isLoaded: false, signIn: undefined as any, setActive: undefined as any };
}

export function useSignUp() {
  return { isLoaded: false, signUp: undefined as any, setActive: undefined as any };
}
