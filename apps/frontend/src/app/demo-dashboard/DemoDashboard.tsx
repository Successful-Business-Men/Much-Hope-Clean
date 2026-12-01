"use client";

import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

// Browser only: the dashboard uses the visitor's own clock and saved text size.
const MuchHopeDashboard = dynamic(() => import("@/components/ui/much-hope-dashboard"), {
  ssr: false,
  loading: () => <p style={{ padding: 32, fontSize: 20, color: "#402479" }}>Loading the dashboard…</p>,
});

function Inner() {
  const router = useRouter();
  const role = useSearchParams().get("role") === "admin" ? "admin" : "volunteer";
  return (
    <MuchHopeDashboard
      role={role}
      userName={role === "admin" ? "Demo Staff" : "Demo Volunteer"}
      userEmail="demo@example.org"
      onSignOut={() => router.push("/demo")}
    />
  );
}

/** The dashboard with sample data, opened from the demo sign-in at /demo. */
export default function DemoDashboard() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}
