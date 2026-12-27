import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  title: "CubePace | 2x2–7x7 Speedcubing Timer",
  description:
    "CubePace is a local-first 2x2–7x7 speedcubing timer with WCA-style scrambles, live stats, and progress tracking.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
