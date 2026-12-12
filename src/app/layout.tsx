import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "@/app/styles/globals.css";
import { HydrationProvider } from "@/components/HydrationProvider";
import AppTopBar from "@/components/AppTopBar";

const inter = Inter({ subsets: ["latin", "cyrillic"] });

export const metadata: Metadata = {
  title: "Raise UP",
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
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                function applyTheme(theme) {
                  document.documentElement.classList.remove('dark', 'navy', 'light');
                  if (theme !== 'light') {
                    document.documentElement.classList.add(theme);
                  }
                }

                // Keep the theme control responsive even before React hydrates.
                // HydrationProvider applies this pending choice to Zustand afterward.
                document.addEventListener('click', function(event) {
                  var target = event.target;
                  if (!target || typeof target.closest !== 'function') return;
                  var button = target.closest('[data-theme-choice]');
                  if (!button) return;

                  var theme = button.getAttribute('data-theme-choice');
                  if (theme !== 'navy' && theme !== 'light') return;

                  applyTheme(theme);
                  if (!window.__RAISE_UP_HYDRATED) {
                    window.__RAISE_UP_PENDING_THEME = theme;
                  }
                });

                try {
                  var theme = null;
                  var store = localStorage.getItem('poker-timer');
                  if (store) {
                    var parsed = JSON.parse(store);
                    theme = parsed?.state?.theme ?? null;
                  }

                  if (theme !== 'navy' && theme !== 'light') {
                    theme = window.matchMedia('(prefers-color-scheme: dark)').matches
                      ? 'navy'
                      : 'light';
                  }

                  applyTheme(theme);
                } catch (e) {}
              })();
            `,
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
