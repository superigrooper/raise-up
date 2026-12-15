import { defaultPresets } from "@/db/presets";
import { getPayoutRows } from "@/lib/tournamentPayouts";
import { DEFAULT_BLIND_GENERATION_RULE } from "@/types/poker";
import type { TournamentSettings } from "@/types/tournament";
import generateBlindsGrid from "@/utils/generateBlindsGrid";

export function createDefaultTournamentSettings(): TournamentSettings {
  const config = { ...defaultPresets[0].config };
  const rows = generateBlindsGrid(config, false).tempGrid;

  return {
    buyIn: {
      price: 1000,
      startingStack: 10_000,
    },
    rebuy: {
      enabled: false,
      price: 1000,
      chips: 10_000,
      availableThroughLevel: 4,
      maxPerPlayer: null,
    },
    addon: {
      enabled: false,
      price: 1000,
      chips: 15_000,
      availableDuringBreakAfterLevel: 4,
    },
    lateRegistration: {
      enabled: false,
      availableThroughLevel: 4,
    },
    blindStructure: {
      config,
      customBlindValues: false,
      generationRule: { ...DEFAULT_BLIND_GENERATION_RULE },
      rows,
    },
    payouts: {
      profile: "home",
      auto: true,
      rows: getPayoutRows(0, "home"),
    },
  };
}
