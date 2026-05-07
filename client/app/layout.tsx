import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import ThemeProvider from "./components/ThemeProvider";
import SeedBootstrap from "./components/SeedBootstrap";

// Modern Teal direction — Inter for the SaaS/finance feel.
// Variable names kept as `--font-geist-*` so existing class refs keep working.
const geistSans = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = JetBrains_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "LifeGlimmora™ — AGI-Native Insurance Intelligence Platform",
  description:
    "Enterprise-grade AGI-native life & health insurance intelligence platform by Glimmora International. Underwriting, claims, fraud detection, medical reasoning, and multi-agent orchestration.",
  icons: {
    icon: "/favicon.ico",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)",  color: "#030712" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="light"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <Script src="https://accounts.google.com/gsi/client" strategy="lazyOnload" />
        <ThemeProvider>
          <SeedBootstrap />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
