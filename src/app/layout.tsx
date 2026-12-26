import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import { Suspense } from "react";
import { Nav } from "@/components/Nav";
import { SyncManager, ViewTracker } from "@/components/SyncManager";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "NTU Course Prep",
  description: "Learn, practise and revise SC1004 Linear Algebra for Computing, SC1001 Python, SC1005 Digital Logic, SC1008 C and C++ Programming, HP1000 Introduction to Psychology, HE1002 Macroeconomics I and HE1004 Mathematics for Economists I.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <Nav />
        {children}
        <SyncManager />
        <Suspense>
          <ViewTracker />
        </Suspense>
      </body>
    </html>
  );
}
