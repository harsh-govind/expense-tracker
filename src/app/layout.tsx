import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import type { CSSProperties } from "react";
import { Toaster } from "sonner";

import { ServiceWorker } from "@/components/pwa/service-worker";
import {
  APP_COLORS,
  APP_DESCRIPTION,
  APP_NAME,
  APP_SHORT_NAME,
} from "@/constants/app/app.constants";
import { AMOUNTS_SCRIPT } from "@/constants/money/money.constants";
import { ThemeProvider } from "@/contexts/theme/theme-context";
import { splashImages } from "@/lib/pwa/splash";
import type { AppLayoutProps } from "@/types/layout/layout.types";

import "./globals.css";

const TOAST_STYLE = {
  "--normal-bg": "var(--surface)",
  "--normal-border": "var(--border)",
  "--normal-text": "var(--foreground)",
  "--border-radius": "1rem",
} as CSSProperties;

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
  title: {
    default: APP_NAME,
    template: `%s | ${APP_NAME}`,
  },
  description: APP_DESCRIPTION,
  appleWebApp: {
    capable: true,
    title: APP_SHORT_NAME,
    statusBarStyle: "default",
    startupImage: splashImages.map(({ name, media }) => ({
      url: `/splash/${name}`,
      media,
    })),
  },
  other: { "apple-mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: APP_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: APP_COLORS.dark },
  ],
};

export default function RootLayout({ children }: AppLayoutProps) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geist.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <script dangerouslySetInnerHTML={{ __html: AMOUNTS_SCRIPT }} />
        <ThemeProvider>
          {children}
          <Toaster position="top-center" style={TOAST_STYLE} />
          <ServiceWorker />
        </ThemeProvider>
      </body>
    </html>
  );
}
