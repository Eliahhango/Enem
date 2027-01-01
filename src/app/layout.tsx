import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { EnemShell } from "@/components/EnemShell";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "http://localhost:3000")
  ),
  title: "ENEM — Proof-of-Work & Milestone Protection",
  description:
    "1-link service offers, held-funds milestone protection, Ed25519 cryptographic Proof-of-Work, repeat retainers, and creator studios.",
  openGraph: {
    title: "ENEM — Proof-of-Work & Milestone Protection",
    description:
      "1-link service offers, held-funds milestone protection, Ed25519 cryptographic Proof-of-Work, and repeat retainers.",
    type: "website",
    siteName: "ENEM",
    images: [
      {
        url: "/images/enem-og-preview.jpg",
        width: 1344,
        height: 756,
        alt: "ENEM — Proof-of-Work & Milestone Protection",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ENEM — Proof-of-Work & Milestone Protection",
    description:
      "1-link service offers, held-funds milestone protection, Ed25519 cryptographic Proof-of-Work, and repeat retainers.",
    images: ["/images/enem-og-preview.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=localStorage.getItem('enem_theme');var d=s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);}catch(e){}})();`,
          }}
        />
      </head>
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased bg-[#F4F4F5] dark:bg-[#111113] text-zinc-900 dark:text-[#EDEDEF]`}
        suppressHydrationWarning
      >
        <EnemShell>{children}</EnemShell>
      </body>
    </html>
  );
}
