import type { Metadata } from "next";
import React, { Suspense } from "react";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "DSA Saathi — DSA, Finally Made Understandable.",
  description:
    "AI-powered DSA learning and placement preparation platform with Understand Mode, interactive dry runs, algorithm visualiser, and SAATHI AI.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="font-sans antialiased">
        <AuthProvider>
          <Suspense fallback={<div className="min-h-screen bg-[#09090E]" />}>
            <AppShell>{children}</AppShell>
          </Suspense>
        </AuthProvider>
      </body>
    </html>
  );
}
