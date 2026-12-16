"use client";

import { useEffect, useState } from "react";
import {
  getNextStandardBigBlind,
  getPreviousStandardBigBlind,
  isStandardBigBlind,
} from "@/utils/generateBlindsGrid";

interface ValidatedNumberInputProps {
  id?: string;
  value: number;
  min: number;
  max?: number;
  step?: number;
  blindScale?: boolean;
  customValues?: boolean;
  allowDecimal?: boolean;
  onChange: (value: number) => void;
  className?: string;
  controlLabel?: string;
  inputRef?: (element: HTMLInputElement | null) => void;
  disabled?: boolean;
}

export default function ValidatedNumberInput({
  id,
  value,
  min,
  max,
  step = 1,
  blindScale = false,
  customValues = false,
  allowDecimal = false,
  onChange,
  className,
  controlLabel,
  inputRef,
  disabled = false,
}: ValidatedNumberInputProps) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = () => {
    const parsed = Number(draft);
    const stepUnits = (parsed - min) / step;
    const isStepAligned =
      Math.abs(stepUnits - Math.round(stepUnits)) < 1e-8;
    const meetsBlindScaleRule =
      blindScale && !customValues
        ? isStandardBigBlind(parsed)
        : blindScale || isStepAligned;
    const isValid =
      draft.trim() !== "" &&
      Number.isFinite(parsed) &&
      (allowDecimal || Number.isInteger(parsed)) &&
      parsed >= min &&
      (max === undefined || parsed <= max) &&
      meetsBlindScaleRule;

    if (!isValid) {
      setDraft(String(value));
      return;
    }

    onChange(parsed);
  };

  const changeByButton = (direction: -1 | 1) => {
    let nextValue: number;
    if (blindScale && !customValues) {
      nextValue =
        direction > 0
          ? getNextStandardBigBlind(value)
          : getPreviousStandardBigBlind(value);
    } else {
      nextValue = value + direction * step;
    }
    nextValue = Math.max(
      min,
      max === undefined ? nextValue : Math.min(max, nextValue),
    );
    setDraft(String(nextValue));
    onChange(nextValue);
  };

  return (
    <div className="inline-flex items-stretch">
      <button
        type="button"
        disabled={disabled || value <= min}
        onClick={() => changeByButton(-1)}
        className="rounded-l-md border border-r-0 border-gray-300 bg-gray-100 px-2 text-sm font-bold text-gray-600 transition-colors hover:bg-gray-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e94560] disabled:cursor-not-allowed disabled:opacity-40 navy:border-slate-800 navy:bg-slate-900 navy:text-slate-300"
        aria-label={
          controlLabel
            ? `Уменьшить значение поля ${controlLabel}`
            : "Уменьшить значение"
        }
      >
        −
      </button>
      <input
        ref={inputRef}
        id={id}
        aria-label={id ? undefined : controlLabel}
        type="number"
        min={min}
        max={max}
        step={blindScale ? "any" : step}
        value={draft}
        disabled={disabled}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
        className={`${className ?? ""} [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none rounded-none`}
      />
      <button
        type="button"
        disabled={disabled || (max !== undefined && value >= max)}
        onClick={() => changeByButton(1)}
        className="rounded-r-md border border-l-0 border-gray-300 bg-gray-100 px-2 text-sm font-bold text-gray-600 transition-colors hover:bg-gray-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e94560] disabled:cursor-not-allowed disabled:opacity-40 navy:border-slate-800 navy:bg-slate-900 navy:text-slate-300"
        aria-label={
          controlLabel
            ? `Увеличить значение поля ${controlLabel}`
            : "Увеличить значение"
        }
      >
        +
      </button>
    </div>
  );
}
