"use client";

import Link from "next/link";
import Footer from "@/components/Footer";
import { usePokerStore } from "@/store/usePokerStore";
import type { Theme } from "@/types/poker";
import getThemeClass from "@/utils/getThemeClass";

export interface SectionHubItem {
  title: string;
  description: string;
  href: string;
  external?: boolean;
  actionLabel?: string;
}

interface SectionHubPageProps {
  eyebrow: string;
  title: string;
  description: string;
  items: SectionHubItem[];
}

const cardClass =
  "group flex min-h-44 flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#e94560] hover:shadow-lg navy:border-slate-800 navy:bg-[#121224] sm:p-6";

function CardContent({ item }: { item: SectionHubItem }) {
  return (
    <>
      <div>
        <h2 className="text-lg font-bold text-gray-900 transition-colors group-hover:text-[#e94560] navy:text-slate-100 sm:text-xl">
          {item.title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-gray-600 navy:text-slate-300">
          {item.description}
        </p>
      </div>
      <span className="mt-5 text-xs font-bold uppercase tracking-wider text-[#e94560]">
        {item.actionLabel ??
          (item.external ? "Открыть ссылку ↗" : "Открыть раздел →")}
      </span>
    </>
  );
}

export default function SectionHubPage({
  eyebrow,
  title,
  description,
  items,
}: SectionHubPageProps) {
  const theme: Theme = usePokerStore((state) => state.theme);

  return (
    <div
      className={`min-h-[calc(100dvh-4rem)] w-full px-4 py-6 font-sans transition-colors duration-200 md:px-8 md:py-8 ${getThemeClass(theme)}`}
    >
      <div className="mx-auto flex w-full max-w-screen-xl flex-col">
        <header className="mb-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm navy:border-slate-800 navy:bg-[#121224] sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#e94560]">
            {eyebrow}
          </p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-gray-900 navy:text-slate-100 sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-gray-600 navy:text-slate-300">
            {description}
          </p>
        </header>

        <main className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) =>
            item.external ? (
              <a
                key={item.href}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className={cardClass}
              >
                <CardContent item={item} />
              </a>
            ) : (
              <Link key={item.href} href={item.href} className={cardClass}>
                <CardContent item={item} />
              </Link>
            ),
          )}
        </main>
        <Footer />
      </div>
    </div>
  );
}
