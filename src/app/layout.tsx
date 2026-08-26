import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";
import { AppStateProvider } from "@/lib/data/AppStateProvider";
import { SetupDraftProvider } from "@/components/setup/SetupDraftProvider";
import { WorldProvider } from "@/components/worlds/WorldProvider";

// Fonts are bundled locally (variable woff2, latin subset) so the production
// build has NO build-time network dependency on Google Fonts. Same
// child-friendly Nova typefaces (Fredoka display + Nunito body), self-hosted.
const fredoka = localFont({
  variable: "--font-fredoka",
  display: "swap",
  src: [
    {
      path: "./fonts/Fredoka-latin.woff2",
      style: "normal",
      weight: "500 700",
    },
  ],
  fallback: ["system-ui", "sans-serif"],
});

const nunito = localFont({
  variable: "--font-nunito",
  display: "swap",
  src: [
    {
      path: "./fonts/Nunito-latin.woff2",
      style: "normal",
      weight: "400 800",
    },
  ],
  fallback: ["system-ui", "sans-serif"],
});

export const metadata: Metadata = {
  title: {
    default: "Nova · AI & Tech Learning for Teens",
    template: "%s · Nova",
  },
  description:
    "Nova helps learners aged 12–18 build original creations and learn how AI really works — thinking first, AI second.",
  applicationName: "Nova",
};

export const viewport: Viewport = {
  themeColor: "#05061a",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${fredoka.variable} ${nunito.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <a
          href="#main-content"
          className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:left-4 focus-visible:top-4 focus-visible:z-[60] focus-visible:rounded-field focus-visible:bg-primary focus-visible:px-4 focus-visible:py-2 focus-visible:font-display focus-visible:font-semibold focus-visible:text-on-primary"
        >
          Skip to main content
        </a>
        <AppStateProvider>
          <WorldProvider>
            <SetupDraftProvider>
              <AppShell>{children}</AppShell>
            </SetupDraftProvider>
          </WorldProvider>
        </AppStateProvider>
      </body>
    </html>
  );
}
