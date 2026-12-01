import type { Metadata } from "next";
import DemoSignIn from "@/components/site/DemoSignIn";

export const metadata: Metadata = {
  title: "Sign In · Much Hope",
  robots: { index: false },
};

/** Demo sign-in: opens the dashboard with sample data. No real accounts. */
export default function DemoPage() {
  return (
    <div className="mh-inner">
      <section className="demo-signin">
        <div className="wrap">
          <div className="contact-card demo-card">
            <h1 className="title-gold">Sign In</h1>
            <p className="lead">This is a preview. Any email and password work, and everything you see is sample data.</p>
            <DemoSignIn />
          </div>
        </div>
      </section>
    </div>
  );
}
