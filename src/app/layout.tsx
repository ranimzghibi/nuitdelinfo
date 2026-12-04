import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { CursorFollower } from "@/components/shared/motion/cursor";
import { SmoothScroll } from "@/components/shared/motion/smooth-scroll";
import { EasterEgg } from "@/features/ocean-quest/components/casino-extras";
import "./globals.css";

/** Heavy, extendable grotesque for the giant words and body copy (variable width axis). */
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "700", "800"],
});

export const metadata: Metadata = {
  title: { default: "Ocean Pulse — Enter the Ocean. Become the Change.", template: "%s · Ocean Pulse" },
  description:
    "Turn every ocean experience into an opportunity to protect the ocean: log sessions, report observations, run beach campaigns and challenges together.",
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${archivo.variable} ${jetbrains.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
        <Toaster theme="light" position="top-center" richColors closeButton />
        <EasterEgg />
        <SmoothScroll />
        <CursorFollower />
      </body>
    </html>
  );
}
