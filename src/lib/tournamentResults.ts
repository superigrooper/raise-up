import { calculateTournamentPrizePool } from "@/lib/tournamentModel";
import { calculatePayoutAmounts } from "@/lib/tournamentPayouts";
import type { TournamentSession } from "@/types/tournament";

function csvCell(value: string | number): string {
  return `"${String(value).replace(/"/g, '""')}"`;
}

/** Build an Excel-friendly CSV export for a completed tournament. */
export function buildTournamentResultsCsv(session: TournamentSession): string {
  const prizePool = calculateTournamentPrizePool(session.participants);
  const payouts = calculatePayoutAmounts(prizePool, session.settings.payouts.rows);
  const payoutByPlace = new Map(
    session.settings.payouts.rows.map(
      (row, index) => [row.place, payouts[index] ?? 0] as const,
    ),
  );
  const completedAt = new Date(
    session.completedAt ?? session.updatedAt,
  ).toISOString();
  const participants = [...session.participants].sort(
    (left, right) =>
      (left.finishPlace ?? Number.MAX_SAFE_INTEGER) -
        (right.finishPlace ?? Number.MAX_SAFE_INTEGER) ||
      left.registeredAt - right.registeredAt,
  );

  const rows: Array<Array<string | number>> = [
    [
      "Турнир",
      "Дата завершения",
      "Призовой фонд",
      "Место",
      "Игрок",
      "Бай-ины",
      "Ребаи",
      "Аддоны",
      "Всего внесено",
      "Выигрыш",
      "Финансовый результат",
    ],
    ...participants.map((participant) => {
      const buyInCount = participant.entries.filter(
        (entry) => entry.kind === "buy-in",
      ).length;
      const rebuyCount = participant.entries.filter(
        (entry) => entry.kind === "rebuy",
      ).length;
      const addonCount = participant.entries.filter(
        (entry) => entry.kind === "addon",
      ).length;
      const investment = participant.entries.reduce(
        (total, entry) => total + entry.amount,
        0,
      );
      const payout =
        participant.finishPlace === null
          ? null
          : (payoutByPlace.get(participant.finishPlace) ?? 0);

      return [
        session.name,
        completedAt,
        prizePool,
        participant.finishPlace ?? "",
        participant.name,
        buyInCount,
        rebuyCount,
        addonCount,
        investment,
        payout ?? "",
        payout === null ? "" : payout - investment,
      ];
    }),
  ];

  return `\uFEFF${rows
    .map((row) => row.map(csvCell).join(";"))
    .join("\r\n")}\r\n`;
}

export function getTournamentResultsFilename(name: string): string {
  const safeName = name
    .normalize("NFKC")
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "-")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  return `${safeName || "tournament"}-results.csv`;
}
