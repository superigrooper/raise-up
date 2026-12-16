import {
  BUILT_IN_BLIND_LADDERS,
  STANDARD_BLIND_LADDER,
} from "@/db/blindLadders";
import type {
  BlindGenerationRule,
  BlindLadder,
  BlindRules,
  StructureBreakSpec,
  StructureLevelOverride,
  StructureSpec,
  TournamentConfig,
  TournamentRow,
} from "@/types/poker";
import {
  calculateAnte,
  calculateSmallBlind,
  getBlindRulesFromTournamentConfig,
} from "@/utils/blindRules";
import generateBlindsGrid from "@/utils/generateBlindsGrid";

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function isFinitePositiveNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function isUniqueStringArray(
  value: unknown,
  maxLength: number,
): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= maxLength &&
    value.every((item) => typeof item === "string" && item.length > 0) &&
    new Set(value).size === value.length
  );
}

export function createStructureItemId(kind: "level" | "break"): string {
  const randomId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${kind}-${randomId}`;
}

export function cloneStructureSpec(spec: StructureSpec): StructureSpec {
  return {
    ...spec,
    progression: { ...spec.progression },
    levelIds: [...spec.levelIds],
    breaks: spec.breaks.map((item) => ({ ...item })),
    rules: {
      sb: {
        ...spec.rules.sb,
        ...(spec.rules.sb.specialCases
          ? { specialCases: { ...spec.rules.sb.specialCases } }
          : {}),
      },
      ante: { ...spec.rules.ante },
      anteStartBB: spec.rules.anteStartBB,
    },
    overrides: Object.fromEntries(
      Object.entries(spec.overrides).map(([id, value]) => [id, { ...value }]),
    ),
  };
}

function normalizeBlindRules(value: unknown): BlindRules | null {
  if (
    !isRecord(value) ||
    !isRecord(value.sb) ||
    !isRecord(value.ante) ||
    !isPositiveInteger(value.anteStartBB)
  ) {
    return null;
  }

  const sbMode = value.sb.mode;
  if (sbMode !== "half" && sbMode !== "ratio") return null;
  if (sbMode === "ratio" && !isFinitePositiveNumber(value.sb.value)) {
    return null;
  }

  let specialCases: Record<number, number> | undefined;
  if (value.sb.specialCases !== undefined) {
    if (!isRecord(value.sb.specialCases)) return null;
    specialCases = {};
    for (const [rawKey, rawValue] of Object.entries(value.sb.specialCases)) {
      const key = Number(rawKey);
      if (!isPositiveInteger(key) || !isFinitePositiveNumber(rawValue)) {
        return null;
      }
      specialCases[key] = rawValue;
    }
  }

  const anteMode = value.ante.mode;
  let ante: BlindRules["ante"];
  if (anteMode === "none" || anteMode === "bb") {
    ante = { mode: anteMode };
  } else if (
    anteMode === "percent" &&
    isFinitePositiveNumber(value.ante.value)
  ) {
    ante = { mode: "percent", value: value.ante.value };
  } else {
    return null;
  }

  return {
    sb:
      sbMode === "half"
        ? { mode: "half", ...(specialCases ? { specialCases } : {}) }
        : {
            mode: "ratio",
            value: value.sb.value as number,
            ...(specialCases ? { specialCases } : {}),
          },
    ante,
    anteStartBB: value.anteStartBB,
  };
}

export function normalizeStructureSpec(value: unknown): StructureSpec | null {
  if (
    !isRecord(value) ||
    value.schemaVersion !== 1 ||
    typeof value.ladderId !== "string" ||
    !BUILT_IN_BLIND_LADDERS.some((ladder) => ladder.id === value.ladderId) ||
    !isPositiveInteger(value.startBB) ||
    typeof value.allowCustomStart !== "boolean" ||
    !isPositiveInteger(value.levelDuration) ||
    !isRecord(value.progression) ||
    !isUniqueStringArray(value.levelIds, 100) ||
    !Array.isArray(value.breaks) ||
    value.breaks.length > 100 ||
    !isRecord(value.overrides)
  ) {
    return null;
  }

  const progressionMode = value.progression.mode;
  if (
    progressionMode !== "standard" &&
    progressionMode !== "increment" &&
    progressionMode !== "percentage" &&
    progressionMode !== "multiplier"
  ) {
    return null;
  }
  if (
    !isPositiveInteger(value.progression.levelCount) ||
    value.progression.levelCount !== value.levelIds.length ||
    !isFinitePositiveNumber(value.progression.value) ||
    !isPositiveInteger(value.progression.roundTo)
  ) {
    return null;
  }

  const levelIdSet = new Set(value.levelIds);
  const breaks: StructureBreakSpec[] = [];
  const breakIds = new Set<string>();
  for (const rawBreak of value.breaks) {
    if (
      !isRecord(rawBreak) ||
      typeof rawBreak.id !== "string" ||
      rawBreak.id.length === 0 ||
      breakIds.has(rawBreak.id) ||
      (rawBreak.afterLevelId !== null &&
        (typeof rawBreak.afterLevelId !== "string" ||
          !levelIdSet.has(rawBreak.afterLevelId))) ||
      !isPositiveInteger(rawBreak.duration) ||
      typeof rawBreak.labelText !== "string" ||
      rawBreak.labelText.trim().length === 0
    ) {
      return null;
    }
    breakIds.add(rawBreak.id);
    breaks.push({
      id: rawBreak.id,
      afterLevelId: rawBreak.afterLevelId as string | null,
      duration: rawBreak.duration,
      labelText: rawBreak.labelText,
    });
  }

  const overrides: Record<string, StructureLevelOverride> = {};
  for (const [id, rawOverride] of Object.entries(value.overrides)) {
    if (!levelIdSet.has(id) || !isRecord(rawOverride)) return null;
    const override: StructureLevelOverride = {};
    for (const key of ["sb", "bb"] as const) {
      if (
        rawOverride[key] !== undefined &&
        !isFinitePositiveNumber(rawOverride[key])
      ) {
        return null;
      }
      if (typeof rawOverride[key] === "number") {
        override[key] = rawOverride[key];
      }
    }
    if (
      rawOverride.ante !== undefined &&
      (typeof rawOverride.ante !== "number" ||
        !Number.isFinite(rawOverride.ante) ||
        rawOverride.ante < 0)
    ) {
      return null;
    }
    if (
      rawOverride.duration !== undefined &&
      !isPositiveInteger(rawOverride.duration)
    ) {
      return null;
    }
    if (
      rawOverride.labelText !== undefined &&
      (typeof rawOverride.labelText !== "string" ||
        rawOverride.labelText.trim().length === 0)
    ) {
      return null;
    }
    if (typeof rawOverride.ante === "number") {
      override.ante = rawOverride.ante;
    }
    if (typeof rawOverride.duration === "number") {
      override.duration = rawOverride.duration;
    }
    if (typeof rawOverride.labelText === "string") {
      override.labelText = rawOverride.labelText;
    }
    overrides[id] = override;
  }

  const rules = normalizeBlindRules(value.rules);
  if (!rules) return null;

  return {
    schemaVersion: 1,
    ladderId: value.ladderId,
    startBB: value.startBB,
    allowCustomStart: value.allowCustomStart,
    levelDuration: value.levelDuration,
    progression: {
      mode: progressionMode,
      levelCount: value.progression.levelCount,
      value: value.progression.value as number,
      roundTo: value.progression.roundTo,
    },
    levelIds: [...value.levelIds],
    breaks,
    rules,
    overrides,
  };
}

export interface CreateStructureSpecInput {
  config: TournamentConfig;
  customBlindValues: boolean;
  generationRule: BlindGenerationRule;
  rows: TournamentRow[];
  existingSpec?: StructureSpec;
  ladder?: BlindLadder;
}

export function createStructureSpecFromLegacy({
  config,
  customBlindValues,
  generationRule,
  rows,
  existingSpec,
  ladder = STANDARD_BLIND_LADDER,
}: CreateStructureSpecInput): StructureSpec {
  const gameRows = rows.filter(
    (row) => !row.isBreak && typeof row.bb === "number",
  );
  if (gameRows.length === 0) {
    throw new Error("Структура должна содержать хотя бы один игровой уровень.");
  }

  const levelIds =
    existingSpec?.levelIds.length === gameRows.length
      ? [...existingSpec.levelIds]
      : gameRows.map((_, index) => `level-${index + 1}`);
  const progression: BlindGenerationRule = {
    ...generationRule,
    levelCount: gameRows.length,
  };
  const rules =
    existingSpec?.rules ?? getBlindRulesFromTournamentConfig(config);
  const baseConfig: TournamentConfig = { ...config, breakEvery: 0 };
  const baseRows = generateBlindsGrid(
    baseConfig,
    customBlindValues,
    progression,
    ladder,
    rules,
  ).tempGrid;

  const overrides: Record<string, StructureLevelOverride> = {};
  gameRows.forEach((row, index) => {
    const base = baseRows[index];
    const rowBB = row.bb as number;
    const override: StructureLevelOverride = {};
    if (row.bb !== base.bb) override.bb = rowBB;
    // SB and ante are derived from the final BB. Only store them when the
    // displayed value differs from the selected rule for this row.
    if (row.sb !== calculateSmallBlind(rowBB, rules.sb)) {
      override.sb = row.sb as number;
    }
    if (row.ante !== calculateAnte(rowBB, rules)) {
      override.ante = row.ante as number;
    }
    if (row.duration !== base.duration) override.duration = row.duration;
    if (row.labelText !== base.labelText) override.labelText = row.labelText;
    if (Object.keys(override).length > 0) overrides[levelIds[index]] = override;
  });

  const previousBreaks = existingSpec?.breaks ?? [];
  const previousBreaksByAnchor = new Map<string, StructureBreakSpec[]>();
  for (const item of previousBreaks) {
    const key = item.afterLevelId ?? "__before_first__";
    const list = previousBreaksByAnchor.get(key) ?? [];
    list.push(item);
    previousBreaksByAnchor.set(key, list);
  }
  const anchorUsage = new Map<string, number>();
  const breaks: StructureBreakSpec[] = [];
  let previousLevelId: string | null = null;
  let levelIndex = 0;
  let breakIndex = 0;
  for (const row of rows) {
    if (row.isBreak) {
      const key = previousLevelId ?? "__before_first__";
      const occurrence = anchorUsage.get(key) ?? 0;
      anchorUsage.set(key, occurrence + 1);
      const old = previousBreaksByAnchor.get(key)?.[occurrence];
      breaks.push({
        id: old?.id ?? `break-${++breakIndex}`,
        afterLevelId: previousLevelId,
        duration: row.duration,
        labelText: row.labelText || "Перерыв",
      });
      continue;
    }
    previousLevelId = levelIds[levelIndex] ?? null;
    levelIndex += 1;
  }

  return {
    schemaVersion: 1,
    ladderId: ladder.id,
    startBB: config.startBB,
    allowCustomStart: customBlindValues,
    levelDuration: config.levelDuration,
    progression,
    levelIds,
    breaks,
    rules,
    overrides,
  };
}

export function generateRowsFromStructureSpec(
  specInput: StructureSpec,
  ladders: readonly BlindLadder[] = BUILT_IN_BLIND_LADDERS,
): TournamentRow[] {
  const spec = normalizeStructureSpec(specInput);
  if (!spec) throw new Error("Описание структуры блайндов некорректно.");

  const ladder = ladders.find((item) => item.id === spec.ladderId);
  if (!ladder) {
    throw new Error(`Лесенка блайндов «${spec.ladderId}» не найдена.`);
  }

  const config: TournamentConfig = {
    startBB: spec.startBB,
    levelDuration: spec.levelDuration,
    useAnte: spec.rules.ante.mode !== "none",
    anteMode: spec.rules.ante.mode === "bb" ? "bb" : "standard",
    anteStartBB: spec.rules.anteStartBB,
    breakEvery: 0,
    breakDuration: spec.breaks[0]?.duration ?? 10,
    warningTime: 0,
  };
  const baseRows = generateBlindsGrid(
    config,
    spec.allowCustomStart,
    { ...spec.progression, levelCount: spec.levelIds.length },
    ladder,
    spec.rules,
  ).tempGrid;
  const breaksByAnchor = new Map<string, StructureBreakSpec[]>();
  for (const item of spec.breaks) {
    const key = item.afterLevelId ?? "__before_first__";
    const list = breaksByAnchor.get(key) ?? [];
    list.push(item);
    breaksByAnchor.set(key, list);
  }

  const rows: TournamentRow[] = [];
  const appendBreaks = (anchor: string | null) => {
    const key = anchor ?? "__before_first__";
    for (const item of breaksByAnchor.get(key) ?? []) {
      rows.push({
        isBreak: true,
        levelNum: "—",
        labelText: item.labelText,
        sb: "—",
        bb: "—",
        ante: "—",
        duration: item.duration,
      });
    }
  };

  appendBreaks(null);
  spec.levelIds.forEach((id, index) => {
    const base = baseRows[index];
    const override = spec.overrides[id] ?? {};
    const bb = override.bb ?? (base.bb as number);
    const row: TournamentRow = {
      ...base,
      levelNum: index + 1,
      labelText: override.labelText ?? `Уровень ${index + 1}`,
      sb: override.sb ?? calculateSmallBlind(bb, spec.rules.sb),
      bb,
      ante: override.ante ?? calculateAnte(bb, spec.rules),
      duration: override.duration ?? base.duration,
    };
    rows.push(row);
    appendBreaks(id);
  });
  return rows;
}

export function updateStructureSpecFromConfig(
  spec: StructureSpec,
  previousConfig: TournamentConfig,
  nextConfig: TournamentConfig,
): StructureSpec {
  let breaks = spec.breaks.map((item) => ({ ...item }));
  if (previousConfig.breakEvery !== nextConfig.breakEvery) {
    const previousByAnchor = new Map(
      breaks.map((item) => [item.afterLevelId, item]),
    );
    breaks =
      nextConfig.breakEvery > 0
        ? spec.levelIds.flatMap((id, index) =>
            (index + 1) % nextConfig.breakEvery === 0
              ? [
                  {
                    id:
                      previousByAnchor.get(id)?.id ??
                      createStructureItemId("break"),
                    afterLevelId: id,
                    duration: nextConfig.breakDuration,
                    labelText: "Перерыв",
                  },
                ]
              : [],
          )
        : [];
  } else if (previousConfig.breakDuration !== nextConfig.breakDuration) {
    breaks = breaks.map((item) => ({
      ...item,
      duration: nextConfig.breakDuration,
    }));
  }

  const adaptedRules = getBlindRulesFromTournamentConfig(nextConfig);
  const rules: BlindRules = {
    sb: spec.rules.sb,
    ante:
      previousConfig.useAnte !== nextConfig.useAnte ||
      previousConfig.anteMode !== nextConfig.anteMode
        ? adaptedRules.ante
        : spec.rules.ante,
    anteStartBB:
      previousConfig.anteStartBB !== nextConfig.anteStartBB
        ? nextConfig.anteStartBB
        : spec.rules.anteStartBB,
  };

  return {
    ...spec,
    startBB: nextConfig.startBB,
    levelDuration: nextConfig.levelDuration,
    rules,
    breaks,
  };
}

export function insertStructureLevel(
  spec: StructureSpec,
  index: number,
): StructureSpec {
  const levelIds = [...spec.levelIds];
  levelIds.splice(index, 0, createStructureItemId("level"));
  return {
    ...spec,
    levelIds,
    progression: { ...spec.progression, levelCount: levelIds.length },
  };
}

export function removeStructureLevel(
  spec: StructureSpec,
  index: number,
): StructureSpec {
  const levelIds = [...spec.levelIds];
  const [removedId] = levelIds.splice(index, 1);
  const previousId = levelIds[index - 1] ?? null;
  const breaks = spec.breaks.map((item) =>
    item.afterLevelId === removedId
      ? { ...item, afterLevelId: previousId }
      : item,
  );
  const overrides = { ...spec.overrides };
  if (removedId) delete overrides[removedId];
  return {
    ...spec,
    levelIds,
    breaks,
    overrides,
    progression: { ...spec.progression, levelCount: levelIds.length },
  };
}

export function insertStructureBreak(
  spec: StructureSpec,
  breakIndex: number,
  afterLevelId: string | null,
  duration: number,
): StructureSpec {
  const breaks = [...spec.breaks];
  breaks.splice(breakIndex, 0, {
    id: createStructureItemId("break"),
    afterLevelId,
    duration,
    labelText: "Перерыв",
  });
  return { ...spec, breaks };
}

export function removeStructureBreak(
  spec: StructureSpec,
  breakIndex: number,
): StructureSpec {
  return {
    ...spec,
    breaks: spec.breaks.filter((_, index) => index !== breakIndex),
  };
}
