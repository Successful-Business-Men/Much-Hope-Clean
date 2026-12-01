import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Inter, Playfair_Display } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";

/*
 * Two typefaces: Playfair Display for
 * headings and Inter for body text, buttons and navigation. Styles use them
 * through the --font-text and --font-heading variables.
 */
const textFont = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-text",
});

const headingFont = Playfair_Display({
  subsets: ["latin"],
  display: "swap",
  style: ["normal", "italic"],
  variable: "--font-heading",
});

export const metadata: Metadata = {
  title: "Much Hope · Volunteer with Us",
  description:
    "Serving the homeless community in San Jose, CA - providing food, clothing, and hygiene materials through volunteer-driven outreach. Donate today.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${textFont.variable} ${headingFont.variable}`}>
      <body>
        <ClerkProvider>{children}</ClerkProvider>
      </body>
    </html>
  );
}
