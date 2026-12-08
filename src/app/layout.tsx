import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { AppHeader } from "@/components/layout/app-header";
import { AuthProvider } from "@/components/providers/auth-provider";
import { ClickRelayListener } from "@/components/layout/click-relay-listener";
import { CloudBackupAutoRunner } from "@/components/layout/cloud-backup";
import { StoreHydrator } from "@/components/layout/store-hydrator";
import { Toaster } from "@/components/ui/sonner";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "StepGuide",
  description: "브라우저에서 바로 만드는 인터랙티브 단계별 가이드",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <AuthProvider>
          <StoreHydrator />
          <CloudBackupAutoRunner />
          <ClickRelayListener />
          <AppHeader />
          <main className="flex flex-1 flex-col">{children}</main>
          <Toaster position="bottom-right" />
        </AuthProvider>
      </body>
    </html>
  );
}
