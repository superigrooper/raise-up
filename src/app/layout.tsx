import type { Metadata, Viewport } from "next";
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
        <script
          id="raise-up-install-prompt-capture"
          dangerouslySetInnerHTML={{
            __html:
              "window.addEventListener('beforeinstallprompt', function(event) {\n" +
              "  event.preventDefault();\n" +
              "  window.__RAISE_UP_INSTALL_PROMPT = event;\n" +
              "  window.dispatchEvent(new Event('raiseupinstallprompt'));\n" +
              "});",
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function() {\n" +
              "  function applyTheme(theme) {\n" +
              "    document.documentElement.classList.remove('dark', 'navy', 'light');\n" +
              "    document.documentElement.classList.add(theme);\n" +
              "  }\n" +
              "  document.addEventListener('click', function(event) {\n" +
              "    var target = event.target;\n" +
              "    if (!target || typeof target.closest !== 'function') return;\n" +
              "    var button = target.closest('[data-theme-choice]');\n" +
              "    if (!button) return;\n" +
              "    var theme = button.getAttribute('data-theme-choice');\n" +
              "    if (theme !== 'navy' && theme !== 'light') return;\n" +
              "    applyTheme(theme);\n" +
              "    if (!window.__RAISE_UP_HYDRATED) window.__RAISE_UP_PENDING_THEME = theme;\n" +
              "  });\n" +
              "  try {\n" +
              "    var theme = null;\n" +
              "    var store = localStorage.getItem('poker-timer');\n" +
              "    if (store) { var parsed = JSON.parse(store); theme = parsed?.state?.theme ?? null; }\n" +
              "    if (theme !== 'navy' && theme !== 'light') {\n" +
              "      theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'navy' : 'light';\n" +
              "    }\n" +
              "    applyTheme(theme);\n" +
              "  } catch (e) {}\n" +
              "})();",
          }}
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
