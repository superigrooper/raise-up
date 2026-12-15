import type { BlindRules, SmallBlindRule, TournamentConfig } from "@/types/poker";

/**
 * Адаптер для существующего TournamentConfig.
 * Пока настройки и сохранённые форматы не меняются, старые поля useAnte/anteMode
 * преобразуются в самостоятельные правила малого блайнда и анте.
 */
export function getBlindRulesFromTournamentConfig(
  config: TournamentConfig,
): BlindRules {
  const ante =
    !config.useAnte
      ? ({ mode: "none" } as const)
      : config.anteMode === "bb"
        ? ({ mode: "bb" } as const)
        : ({ mode: "percent", value: 10 } as const);

  return {
    sb: {
      mode: "half",
      // Сохраняет историческое исключение: при BB = 5 малый блайнд равен 2.
      specialCases: { 5: 2 },
    },
    ante,
    anteStartBB: config.anteStartBB,
  };
}

export function calculateSmallBlind(
  bigBlind: number,
  rule: SmallBlindRule,
): number {
  const specialCase = rule.specialCases?.[bigBlind];
  if (specialCase !== undefined) return specialCase;

  return rule.mode === "half" ? bigBlind / 2 : bigBlind * rule.value;
}

export function calculateAnte(bigBlind: number, rules: BlindRules): number {
  if (bigBlind < rules.anteStartBB || rules.ante.mode === "none") return 0;

  if (rules.ante.mode === "bb") return bigBlind;

  return Math.max(1, Math.round((bigBlind * rules.ante.value) / 100));
}
