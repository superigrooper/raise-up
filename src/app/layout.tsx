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
                try {
                  var theme = null;

                  var store = localStorage.getItem('poker-timer');
                  if (store) {
                    var parsed = JSON.parse(store);
                    theme = parsed?.state?.theme ?? null;
                  }

                  if (!theme) {
                    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                    theme = prefersDark ? 'navy' : 'light';
                  }

                  document.documentElement.classList.remove('navy');
                  if (theme === 'navy') {
                    document.documentElement.classList.add('navy');
                  }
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
