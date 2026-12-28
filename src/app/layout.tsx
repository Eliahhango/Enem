import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { OnaShell } from "@/components/OnaShell";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "ONA — Connected Digital Ecosystem",
  description:
    "Unified workspace for knowledge, community, creative production, and commerce.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased bg-[#F4F4F5] dark:bg-[#111113] text-zinc-900 dark:text-[#EDEDEF]`}
        suppressHydrationWarning
      >
        <OnaShell>{children}</OnaShell>
      </body>
    </html>
  );
}
