import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AccountWatch } from "@/components/layout/account-watch";
import { OpenInAppDrawer } from "@/components/layout/open-in-app-drawer";
import { ServiceWorkerRegistration } from "@/components/service-worker-registration";
import { NavProgress } from "@/components/layout/nav-progress";
import { QueryProvider } from "@/providers/query-provider";
import { siteUrl } from "@/shared/constants/site";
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
  title: {
    template: "%s | WalletShelf",
    default: "WalletShelf | Minimal Personal Finance Tracker",
  },
  description:
    "A sleek, offline-first personal expense tracker. Manage your budgets, track transactions, and achieve your financial goals with ease.",
  keywords: [
    "expense tracker",
    "budget manager",
    "personal finance",
    "PWA",
    "offline",
  ],
  authors: [{ name: "WalletShelf Team" }],
  creator: "WalletShelf Team",
  manifest: "/manifest.json",
  applicationName: "WalletShelf",
  metadataBase: new URL(siteUrl()),
  // Titles and descriptions come from each page; the share image is
  // app/opengraph-image.tsx.
  openGraph: { type: "website", siteName: "WalletShelf" },
  twitter: { card: "summary_large_image" },
  icons: {
    // favicon.ico is added from the app folder; this one stays sharp at any size.
    icon: [{ url: "/icons/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/apple-touch-icon.png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "WalletShelf",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f766e",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <body className="bg-background text-foreground antialiased">
        <QueryProvider>
          <NavProgress />
          {children}
          <ServiceWorkerRegistration />
          <AccountWatch />
          <OpenInAppDrawer />
        </QueryProvider>
      </body>
    </html>
  );
}
