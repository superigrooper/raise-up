"use client";

import { useParams } from "next/navigation";
import TournamentSessionPage from "../TournamentSessionPage";

export default function LegacyTournamentSessionPage() {
  const params = useParams<{ id: string }>();
  return (
    <TournamentSessionPage sessionId={decodeURIComponent(params.id)} />
  );
}
