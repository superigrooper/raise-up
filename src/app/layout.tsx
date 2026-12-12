import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Inter } from "next/font/google";
import "@/app/styles/globals.css";
import AppTopBar from "@/components/AppTopBar";
import { HydrationProvider } from "@/components/HydrationProvider";

const inter = Inter({ subsets: ["latin", "cyrillic"] });

export const metadata: Metadata = {
  title: "RAISE-UP",
  description:
    "Турнирный покерный таймер, самостоятельный режим H.O.R.S.E. и справочник игрока.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "RAISE-UP",
  },
  icons: {
    icon: [
      {
        url: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: "/icons/icon-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
      },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#090916",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <Script
          id="raise-up-early-init"
          src="/early-init.js"
          strategy="beforeInteractive"
        />
      </head>
      <body className={inter.className}>
        <HydrationProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:border focus:border-[#e94560] focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-bold focus:text-gray-900 navy:focus:bg-[#121224] navy:focus:text-white"
          >
            Перейти к содержимому
          </a>
          <AppTopBar />
          <div id="main-content" tabIndex={-1}>
            {children}
          </div>
        </HydrationProvider>
      </body>
    </html>
  );
}
