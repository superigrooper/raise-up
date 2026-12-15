"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import TournamentSessionPage from "../TournamentSessionPage";

function QuerySessionContent() {
  const searchParams = useSearchParams();
  return <TournamentSessionPage sessionId={searchParams.get("id") ?? ""} />;
}

export default function TournamentSessionRoutePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-[70vh] p-5 md:p-8">
          <p className="mx-auto max-w-5xl text-sm text-gray-500">
            Загружаем турнир…
          </p>
        </main>
      }
    >
      <QuerySessionContent />
    </Suspense>
  );
}
