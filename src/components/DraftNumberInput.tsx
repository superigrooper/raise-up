"use client";

import { useEffect, useState } from "react";

interface DraftNumberInputProps {
  id?: string;
  ariaLabel?: string;
  value: number | string;
  min: number;
  max?: number;
  step?: number;
  allowDecimal?: boolean;
  onChange: (value: string) => void;
  className?: string;
  disabled?: boolean;
}

const buttonBaseClassName =
  "flex w-7 shrink-0 items-center justify-center border border-gray-300 bg-gray-100 text-sm font-bold text-gray-600 transition-colors hover:bg-gray-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e94560] disabled:cursor-not-allowed disabled:opacity-40 navy:border-slate-800 navy:bg-slate-900 navy:text-slate-300";

function getDecimalPlaces(value: number): number {
  const text = value.toString();
  if (text.includes("e-")) {
    return Number(text.split("e-")[1]) || 0;
  }
  return text.split(".")[1]?.length ?? 0;
}

export default function DraftNumberInput({
  id,
  ariaLabel,
  value,
  min,
  max,
  step,
  allowDecimal = false,
  onChange,
  className = "",
  disabled = false,
}: DraftNumberInputProps) {
  const effectiveStep = step ?? (allowDecimal ? 0.1 : 1);
  const controlLabel = ariaLabel ?? id ?? "Числовое поле";
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const numericValue = Number(value);
  const hasValidValue =
    String(value).trim() !== "" &&
    Number.isFinite(numericValue) &&
    numericValue >= min &&
    (max === undefined || numericValue <= max);
  const draftNumericValue = Number(draft);
  const hasValidDraft =
    draft.trim() !== "" &&
    Number.isFinite(draftNumericValue) &&
    (allowDecimal || Number.isSafeInteger(draftNumericValue)) &&
    draftNumericValue >= min &&
    (max === undefined || draftNumericValue <= max);

  const commitDraft = () => {
    if (!hasValidDraft) {
      setDraft(String(value));
      return;
    }

    const normalized = allowDecimal
      ? draftNumericValue
      : Math.floor(draftNumericValue);
    const formatted = String(normalized);
    setDraft(formatted);
    onChange(formatted);
  };

  const updateByStep = (direction: -1 | 1) => {
    const currentValue = hasValidDraft
      ? draftNumericValue
      : hasValidValue
        ? numericValue
        : min;
    const precision = allowDecimal
      ? Math.min(
          8,
          Math.max(
            getDecimalPlaces(effectiveStep),
            getDecimalPlaces(currentValue),
          ),
        )
      : 0;
    const nextValue = Math.max(
      min,
      Math.min(
        max ?? Number.MAX_SAFE_INTEGER,
        currentValue + direction * effectiveStep,
      ),
    );
    const formatted = String(Number(nextValue.toFixed(precision)));
    setDraft(formatted);
    onChange(formatted);
  };

  const canDecrease = hasValidDraft
    ? draftNumericValue > min
    : hasValidValue && numericValue > min;
  const canIncrease =
    max === undefined ||
    (hasValidDraft
      ? draftNumericValue < max
      : !hasValidValue || numericValue < max);

  return (
    <div className="flex w-full min-w-0 items-stretch">
      <button
        type="button"
        disabled={disabled || !canDecrease}
        onClick={() => updateByStep(-1)}
        aria-label={`Уменьшить значение поля ${controlLabel}`}
        className={`${buttonBaseClassName} rounded-l-md border-r-0`}
      >
        −
      </button>
      <input
        id={id}
        type="number"
        inputMode={allowDecimal ? "decimal" : "numeric"}
        min={min}
        max={max}
        step={allowDecimal ? "any" : 1}
        value={draft}
        disabled={disabled}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commitDraft}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
        aria-label={ariaLabel}
        className={`min-w-0 flex-1 rounded-none border-y border-x-0 border-gray-300 bg-white px-2 py-2 text-center text-sm text-gray-900 outline-none transition-colors focus:border-[#e94560] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none navy:bg-slate-900 navy:text-slate-100 ${className}`}
      />
      <button
        type="button"
        disabled={disabled || !canIncrease}
        onClick={() => updateByStep(1)}
        aria-label={`Увеличить значение поля ${controlLabel}`}
        className={`${buttonBaseClassName} rounded-r-md border-l-0`}
      >
        +
      </button>
    </div>
  );
}
