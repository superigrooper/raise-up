"use client";

import { useEffect, useState } from "react";

interface NumberStepperProps {
  id: string;
  label: string;
  value: number | string;
  min: number;
  max?: number;
  step?: number;
  allowDecimal?: boolean;
  displayEmptyWhenZero?: boolean;
  required?: boolean;
  testId?: string;
  onChange: (value: string) => void;
  className?: string;
  wrapperClassName?: string;
  disabled?: boolean;
}

const buttonBaseClassName =
  "flex w-8 shrink-0 items-center justify-center border border-gray-300 bg-gray-100 text-sm font-bold text-gray-600 transition-colors hover:bg-gray-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e94560] disabled:cursor-not-allowed disabled:opacity-40 navy:border-slate-800 navy:bg-slate-900 navy:text-slate-300";

function getDecimalPlaces(value: number): number {
  const text = value.toString();
  if (text.includes("e-")) {
    return Number(text.split("e-")[1]) || 0;
  }
  return text.split(".")[1]?.length ?? 0;
}

function getDisplayValue(
  value: number | string,
  displayEmptyWhenZero: boolean,
): string {
  return displayEmptyWhenZero && Number(value) === 0 ? "" : String(value);
}

export default function NumberStepper({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  allowDecimal = false,
  displayEmptyWhenZero = false,
  required = false,
  testId,
  onChange,
  className = "",
  wrapperClassName = "",
  disabled = false,
}: NumberStepperProps) {
  const [draft, setDraft] = useState(
    getDisplayValue(value, displayEmptyWhenZero),
  );

  useEffect(() => {
    setDraft(getDisplayValue(value, displayEmptyWhenZero));
  }, [value, displayEmptyWhenZero]);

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
    if (displayEmptyWhenZero && draft.trim() === "") {
      setDraft("");
      onChange("0");
      return;
    }

    if (!hasValidDraft) {
      setDraft(getDisplayValue(value, displayEmptyWhenZero));
      return;
    }

    const precision = allowDecimal ? getDecimalPlaces(step) : 0;
    const normalized = Math.min(
      max ?? Number.MAX_SAFE_INTEGER,
      Math.max(
        min,
        precision === 0 ? Math.floor(draftNumericValue) : draftNumericValue,
      ),
    );
    const formatted = String(
      Number(normalized.toFixed(Math.min(8, precision))),
    );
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
          Math.max(getDecimalPlaces(step), getDecimalPlaces(currentValue)),
        )
      : 0;
    const nextValue = Math.max(
      min,
      Math.min(max ?? Number.MAX_SAFE_INTEGER, currentValue + direction * step),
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
    <div className={`flex w-full min-w-0 items-stretch ${wrapperClassName}`}>
      <button
        type="button"
        disabled={disabled || !canDecrease}
        onClick={() => updateByStep(-1)}
        aria-label={`Уменьшить значение поля ${label}`}
        className={`${buttonBaseClassName} rounded-l-lg border-r-0`}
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
        required={required}
        data-testid={testId}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commitDraft}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
        aria-label={label}
        className={`min-w-0 flex-1 rounded-none border-y border-x-0 border-gray-300 bg-white px-2 py-2 text-center text-sm font-bold text-gray-900 outline-none transition-colors focus:border-[#e94560] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none navy:bg-slate-900 navy:text-slate-100 ${className}`}
      />
      <button
        type="button"
        disabled={disabled || !canIncrease}
        onClick={() => updateByStep(1)}
        aria-label={`Увеличить значение поля ${label}`}
        className={`${buttonBaseClassName} rounded-r-lg border-l-0`}
      >
        +
      </button>
    </div>
  );
}
