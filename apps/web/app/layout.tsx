import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { AuthProvider } from "../components/AuthProvider";
import ServiceWorkerRegister from "../components/ServiceWorkerRegister";

import "./globals.css";

export const metadata: Metadata = {
  title: "CubePace | 2x2–7x7 Speedcubing Timer",
  description:
    "CubePace is a local-first 2x2–7x7 speedcubing timer with WCA-style scrambles, live stats, and progress tracking.",
  manifest: "/manifest.webmanifest",
  applicationName: "CubePace",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "CubePace",
  },
  icons: {
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0e14",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <ServiceWorkerRegister />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
