import type {
  BlindGenerationRule,
  TournamentConfig,
  StructureSpec,
  TournamentRow,
} from "@/types/poker";
import { DEFAULT_BLIND_GENERATION_RULE } from "@/types/poker";
import calcSbFromBb from "@/utils/calcSbFromBb";
import { isStandardBigBlind } from "@/utils/generateBlindsGrid";
import reindexGrid from "@/utils/reindexGrid";
import {
  createStructureSpecFromLegacy,
  generateRowsFromStructureSpec,
  normalizeStructureSpec,
} from "@/utils/structureSpec";

export const TOURNAMENT_STRUCTURE_JSON_FORMAT =
  "raise-up-tournament-structure" as const;
export const TOURNAMENT_STRUCTURE_JSON_VERSION = 3 as const;
export const MAX_TOURNAMENT_STRUCTURE_ROWS = 200;
export const MAX_TOURNAMENT_STRUCTURE_JSON_CHARACTERS = 512_000;

export interface TournamentStructureJsonFile {
  format: typeof TOURNAMENT_STRUCTURE_JSON_FORMAT;
  version: typeof TOURNAMENT_STRUCTURE_JSON_VERSION;
  exportedAt: string;
  name: string;
  config: TournamentConfig;
  customBlindValues: boolean;
  generationRule: BlindGenerationRule;
  structureSpec: StructureSpec;
  grid: TournamentRow[];
}

interface CreateTournamentStructureJsonInput {
  name: string;
  config: TournamentConfig;
  customBlindValues: boolean;
  generationRule: BlindGenerationRule;
  structureSpec?: StructureSpec;
  grid: TournamentRow[];
}

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readPositiveNumber(
  record: JsonRecord,
  key: string,
  label: string,
): number {
  const value = record[key];

  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value <= 0 ||
    value > Number.MAX_SAFE_INTEGER
  ) {
    throw new Error(`В поле «${label}» должно быть положительное число.`);
  }

  return value;
}

function readInteger(
  record: JsonRecord,
  key: string,
  label: string,
  min: number,
  max = Number.MAX_SAFE_INTEGER,
): number {
  const value = record[key];

  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < min ||
    value > max
  ) {
    throw new Error(
      `В поле «${label}» должно быть целое число от ${min} до ${max}.`,
    );
  }

  return value;
}

function readConfig(value: unknown): TournamentConfig {
  if (!isRecord(value)) {
    throw new Error("В JSON отсутствуют параметры турнира.");
  }

  if (typeof value.useAnte !== "boolean") {
    throw new Error(
      "Параметр «Использовать анте» должен быть логическим значением.",
    );
  }
  if (value.anteMode !== "standard" && value.anteMode !== "bb") {
    throw new Error("Неизвестный режим анте в JSON-файле.");
  }

  const config: TournamentConfig = {
    startBB: readInteger(value, "startBB", "Стартовый ББ", 1),
    levelDuration: readInteger(
      value,
      "levelDuration",
      "Длительность игрового уровня",
      1,
    ),
    useAnte: value.useAnte,
    anteMode: value.anteMode,
    anteStartBB: readInteger(value, "anteStartBB", "Порог анте", 1),
    breakEvery: readInteger(value, "breakEvery", "Частота перерывов", 1),
    breakDuration: readInteger(
      value,
      "breakDuration",
      "Длительность перерыва",
      1,
    ),
    warningTime: readInteger(value, "warningTime", "Время предупреждения", 0),
  };

  return config;
}

function readGrid(
  value: unknown,
  customBlindValues: boolean,
  preserveStructureRows: boolean,
): TournamentRow[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error("В JSON должна быть непустая сетка уровней.");
  }
  if (value.length > MAX_TOURNAMENT_STRUCTURE_ROWS) {
    throw new Error(
      `В сетке слишком много блоков. Максимум — ${MAX_TOURNAMENT_STRUCTURE_ROWS}.`,
    );
  }

  const rows = value.map((rawRow, index): TournamentRow => {
    if (!isRecord(rawRow) || typeof rawRow.isBreak !== "boolean") {
      throw new Error(`Блок №${index + 1} имеет неверный формат.`);
    }

    const duration = readInteger(
      rawRow,
      "duration",
      `Длительность блока №${index + 1}`,
      1,
    );

    if (rawRow.isBreak) {
      const labelText =
        preserveStructureRows && typeof rawRow.labelText === "string"
          ? rawRow.labelText.trim()
          : "Перерыв";
      if (!labelText) {
        throw new Error(`В блоке №${index + 1} не указано название перерыва.`);
      }

      return {
        isBreak: true,
        levelNum: "—",
        labelText,
        sb: "—",
        bb: "—",
        ante: "—",
        duration,
      };
    }

    const bb = readInteger(
      rawRow,
      "bb",
      `Большой блайнд блока №${index + 1}`,
      1,
    );
    const ante = readInteger(rawRow, "ante", `Анте блока №${index + 1}`, 0);

    if (!customBlindValues && !isStandardBigBlind(bb)) {
      throw new Error(
        `В блоке №${index + 1} используется нестандартный ББ, но в файле выключены кастомные значения блайндов.`,
      );
    }

    const sb = preserveStructureRows
      ? readPositiveNumber(
          rawRow,
          "sb",
          `Малый блайнд блока №${index + 1}`,
        )
      : calcSbFromBb(bb);
    const labelText =
      preserveStructureRows && typeof rawRow.labelText === "string"
        ? rawRow.labelText.trim()
        : "Уровень 1";
    if (!labelText) {
      throw new Error(`В блоке №${index + 1} не указано название уровня.`);
    }

    return {
      isBreak: false,
      levelNum: 1,
      labelText,
      sb,
      bb,
      ante,
      duration,
    };
  });

  if (!rows.some((row) => !row.isBreak)) {
    throw new Error("В сетке должен быть хотя бы один игровой уровень.");
  }

  if (preserveStructureRows) {
    let levelNumber = 0;
    return rows.map((row) => {
      if (row.isBreak) return row;
      levelNumber += 1;
      return { ...row, levelNum: levelNumber };
    });
  }

  return reindexGrid(rows);
}

export function createTournamentStructureJson({
  name,
  config,
  customBlindValues,
  generationRule,
  structureSpec,
  grid,
}: CreateTournamentStructureJsonInput): TournamentStructureJsonFile {
  const spec =
    structureSpec ??
    createStructureSpecFromLegacy({
      config,
      customBlindValues,
      generationRule,
      rows: grid,
    });

  return {
    format: TOURNAMENT_STRUCTURE_JSON_FORMAT,
    version: TOURNAMENT_STRUCTURE_JSON_VERSION,
    exportedAt: new Date().toISOString(),
    name: name.trim() || "Моя структура",
    config: { ...config },
    customBlindValues,
    generationRule: { ...generationRule },
    structureSpec: spec,
    grid: grid.map((row) => ({ ...row })),
  };
}

export function parseTournamentStructureJson(
  content: string,
): TournamentStructureJsonFile {
  if (content.length > MAX_TOURNAMENT_STRUCTURE_JSON_CHARACTERS) {
    throw new Error("JSON-файл слишком большой.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("Не удалось прочитать файл: это некорректный JSON.");
  }

  if (!isRecord(parsed)) {
    throw new Error("JSON-файл должен содержать объект структуры RAISE-UP.");
  }
  if (parsed.format !== TOURNAMENT_STRUCTURE_JSON_FORMAT) {
    throw new Error("Это не JSON-файл структуры турнира RAISE-UP.");
  }
  if (
    parsed.version !== 1 &&
    parsed.version !== 2 &&
    parsed.version !== TOURNAMENT_STRUCTURE_JSON_VERSION
  ) {
    throw new Error(
      `Версия JSON-файла не поддерживается. Поддерживаются версии 1, 2 и ${TOURNAMENT_STRUCTURE_JSON_VERSION}.`,
    );
  }
  if (
    typeof parsed.name !== "string" ||
    parsed.name.trim().length === 0 ||
    parsed.name.trim().length > 50
  ) {
    throw new Error(
      "Название структуры в JSON должно содержать от 1 до 50 символов.",
    );
  }
  if (
    typeof parsed.exportedAt !== "string" ||
    Number.isNaN(Date.parse(parsed.exportedAt))
  ) {
    throw new Error("В JSON отсутствует корректная дата экспорта.");
  }
  if (typeof parsed.customBlindValues !== "boolean") {
    throw new Error("В JSON не указан режим кастомных значений блайндов.");
  }

  const config = readConfig(parsed.config);
  if (!parsed.customBlindValues) {
    if (
      !isStandardBigBlind(config.startBB) ||
      !isStandardBigBlind(config.anteStartBB)
    ) {
      throw new Error(
        "В настройках используются нестандартные ББ, но кастомные значения блайндов выключены.",
      );
    }
  }

  const rawRule =
    parsed.version === 1
      ? DEFAULT_BLIND_GENERATION_RULE
      : parsed.generationRule;
  if (
    !isRecord(rawRule) ||
    !["standard", "increment", "percentage", "multiplier"].includes(
      String(rawRule.mode),
    ) ||
    typeof rawRule.levelCount !== "number" ||
    !Number.isSafeInteger(rawRule.levelCount) ||
    rawRule.levelCount < 1 ||
    rawRule.levelCount > 100 ||
    typeof rawRule.value !== "number" ||
    !Number.isFinite(rawRule.value) ||
    rawRule.value <= 0 ||
    typeof rawRule.roundTo !== "number" ||
    !Number.isSafeInteger(rawRule.roundTo) ||
    rawRule.roundTo < 1
  ) {
    throw new Error("В JSON указано некорректное правило генерации блайндов.");
  }
  const generationRule: BlindGenerationRule = {
    mode: rawRule.mode as BlindGenerationRule["mode"],
    levelCount: rawRule.levelCount,
    value: rawRule.value,
    roundTo: rawRule.roundTo,
  };
  const grid = readGrid(
    parsed.grid,
    parsed.customBlindValues,
    parsed.version >= 3,
  );
  const structureSpec =
    parsed.version >= 3
      ? normalizeStructureSpec(parsed.structureSpec)
      : createStructureSpecFromLegacy({
          config,
          customBlindValues: parsed.customBlindValues,
          generationRule,
          rows: grid,
        });

  if (!structureSpec) {
    throw new Error("В JSON указана некорректная спецификация структуры блайндов.");
  }
  if (parsed.version >= 3) {
    const generatedGrid = generateRowsFromStructureSpec(structureSpec);
    if (JSON.stringify(generatedGrid) !== JSON.stringify(grid)) {
      throw new Error(
        "Сетка уровней в JSON не соответствует спецификации структуры.",
      );
    }
  }

  return {
    format: TOURNAMENT_STRUCTURE_JSON_FORMAT,
    version: TOURNAMENT_STRUCTURE_JSON_VERSION,
    exportedAt: parsed.exportedAt,
    name: parsed.name.trim(),
    config,
    customBlindValues: parsed.customBlindValues,
    generationRule,
    structureSpec,
    grid,
  };
}
