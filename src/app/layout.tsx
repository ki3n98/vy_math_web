import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import MainLayout from "@/views/layouts/MainLayout";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Vy Math — Middle School Math",
  description: "Learn middle school math one topic at a time with interactive visualizations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geist.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-slate-50 font-[var(--font-geist-sans)]">
        <MainLayout>{children}</MainLayout>
      </body>
    </html>
  );
}
