import { STANDARD_BLIND_LADDER } from "@/db/blindLadders";
import type {
  BlindGenerationRule,
  BlindLadder,
  BlindRules,
  TournamentConfig,
  TournamentRow,
} from "@/types/poker";
import { DEFAULT_BLIND_GENERATION_RULE } from "@/types/poker";
import {
  calculateAnte,
  calculateSmallBlind,
  getBlindRulesFromTournamentConfig,
} from "@/utils/blindRules";

export const BIG_BLINDS_ARRAY: number[] = STANDARD_BLIND_LADDER.steps.map(
  (step) => step * STANDARD_BLIND_LADDER.referenceBB,
);

export function getBlindLadderValueAt(
  ladder: BlindLadder,
  index: number,
): number {
  if (index < ladder.steps.length) {
    return ladder.referenceBB * ladder.steps[index];
  }

  const lastBB = ladder.referenceBB * ladder.steps[ladder.steps.length - 1];
  if (!ladder.continuation) return lastBB;

  const stepsOut = index - (ladder.steps.length - 1);
  return (
    Math.round(
      (lastBB * ladder.continuation.multiplier ** stepsOut) /
        ladder.continuation.roundTo,
    ) * ladder.continuation.roundTo
  );
}

export function getStandardBigBlindAt(index: number): number {
  return getBlindLadderValueAt(STANDARD_BLIND_LADDER, index);
}

function findLadderIndex(value: number, ladder: BlindLadder): number {
  const searchLimit = ladder.continuation
    ? ladder.steps.length + 100
    : ladder.steps.length;

  for (let index = 0; index < searchLimit; index += 1) {
    const candidate = getBlindLadderValueAt(ladder, index);
    if (candidate === value) return index;
    if (candidate > value) break;
  }
  return -1;
}

function getNextBlindLadderValue(value: number, ladder: BlindLadder): number {
  const exactIndex = findLadderIndex(value, ladder);
  if (exactIndex !== -1) return getBlindLadderValueAt(ladder, exactIndex + 1);

  const searchLimit = ladder.continuation
    ? ladder.steps.length + 100
    : ladder.steps.length;

  for (let index = 0; index < searchLimit; index += 1) {
    const candidate = getBlindLadderValueAt(ladder, index);
    if (candidate > value) return candidate;
  }

  return getBlindLadderValueAt(ladder, searchLimit);
}

export function isStandardBigBlind(value: number): boolean {
  return findLadderIndex(value, STANDARD_BLIND_LADDER) !== -1;
}

export function getNextStandardBigBlind(value: number): number {
  return getNextBlindLadderValue(value, STANDARD_BLIND_LADDER);
}

export function getPreviousStandardBigBlind(value: number): number {
  const exactIndex = findLadderIndex(value, STANDARD_BLIND_LADDER);
  if (exactIndex !== -1) {
    return getStandardBigBlindAt(Math.max(0, exactIndex - 1));
  }

  let previous = getStandardBigBlindAt(0);
  const searchLimit = STANDARD_BLIND_LADDER.steps.length + 100;
  for (let index = 1; index < searchLimit; index += 1) {
    const candidate = getStandardBigBlindAt(index);
    if (candidate >= value) return previous;
    previous = candidate;
  }
  return previous;
}

export function getNearestStandardBigBlind(value: number): number {
  let nearest = getStandardBigBlindAt(0);
  let nearestDistance = Math.abs(value - nearest);
  const searchLimit = STANDARD_BLIND_LADDER.steps.length + 100;

  for (let index = 1; index < searchLimit; index += 1) {
    const candidate = getStandardBigBlindAt(index);
    const distance = Math.abs(value - candidate);
    if (distance < nearestDistance) {
      nearest = candidate;
      nearestDistance = distance;
    } else if (candidate > value && distance > nearestDistance) {
      break;
    }
  }

  return nearest;
}

export function getNextBlindValue(
  currentBB: number,
  rule: BlindGenerationRule,
  ladder: BlindLadder = STANDARD_BLIND_LADDER,
): number {
  if (rule.mode === "standard") {
    return getNextBlindLadderValue(currentBB, ladder);
  }
  const raw =
    rule.mode === "increment"
      ? currentBB + rule.value
      : rule.mode === "percentage"
        ? currentBB * (1 + rule.value / 100)
        : currentBB * rule.value;
  const denomination = Math.max(1, Math.floor(rule.roundTo));
  const rounded = Math.round(raw / denomination) * denomination;
  return Math.max(currentBB + denomination, rounded);
}

export default function generateBlindsGrid(
  config: TournamentConfig,
  customBlindValues = false,
  generationRule: BlindGenerationRule = DEFAULT_BLIND_GENERATION_RULE,
  ladder: BlindLadder = STANDARD_BLIND_LADDER,
  rulesOverride?: BlindRules,
): { tempGrid: TournamentRow[]; totalMinutes: number } {
  let totalMinutes = 0;
  const tempGrid: TournamentRow[] = [];
  const levelCount = Math.max(
    1,
    Math.min(100, Math.floor(generationRule.levelCount)),
  );
  let currentBB = config.startBB;
  if (!customBlindValues) {
    let index = 0;
    const maxIndex = ladder.continuation
      ? ladder.steps.length + 100
      : ladder.steps.length - 1;
    while (
      index < maxIndex &&
      getBlindLadderValueAt(ladder, index) < config.startBB
    ) {
      index += 1;
    }
    currentBB = getBlindLadderValueAt(ladder, index);
  }

  const blindRules =
    rulesOverride ?? getBlindRulesFromTournamentConfig(config);

  for (let level = 1; level <= levelCount; level += 1) {
    if (level > 1) {
      currentBB = getNextBlindValue(currentBB, generationRule, ladder);
    }
    const ante = calculateAnte(currentBB, blindRules);
    tempGrid.push({
      isBreak: false,
      levelNum: level,
      labelText: `Уровень ${level}`,
      sb: calculateSmallBlind(currentBB, blindRules.sb),
      bb: currentBB,
      ante,
      duration: config.levelDuration,
    });
    totalMinutes += config.levelDuration;
    if (config.breakEvery > 0 && level % config.breakEvery === 0) {
      tempGrid.push({
        isBreak: true,
        levelNum: "—",
        labelText: "Перерыв",
        sb: "—",
        bb: "—",
        ante: "—",
        duration: config.breakDuration,
      });
      totalMinutes += config.breakDuration;
    }
  }
  return { tempGrid, totalMinutes };
}
