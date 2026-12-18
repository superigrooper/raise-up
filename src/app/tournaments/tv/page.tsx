"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import TournamentTvViewer from "@/components/TournamentTvViewer";

function TournamentTvRouteContent() {
  const searchParams = useSearchParams();
  return <TournamentTvViewer streamId={searchParams.get("id") ?? ""} />;
}

export default function TournamentTvPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-dvh items-center justify-center bg-[#0b111b] px-5 py-10 text-white">
          <p className="text-sm text-slate-400">Подключаем ТВ-экран…</p>
        </main>
      }
    >
      <TournamentTvRouteContent />
    </Suspense>
  );
}
