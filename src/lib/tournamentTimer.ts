export function getTournamentRemainingSeconds(
  secondsRemaining: number,
  updatedAt: number,
  now: number,
): number {
  const elapsedSeconds = Math.max(
    0,
    Math.floor((now - updatedAt) / 1000),
  );

  return Math.max(0, secondsRemaining - elapsedSeconds);
}
