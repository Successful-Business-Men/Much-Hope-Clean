import type { Metadata } from "next";
import DemoDashboard from "./DemoDashboard";

export const metadata: Metadata = {
  title: "Dashboard Preview · Much Hope",
  robots: { index: false },
};

export default function DemoDashboardPage() {
  return <DemoDashboard />;
}
