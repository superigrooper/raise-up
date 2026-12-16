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

export default function DraftNumberInput({
  id,
  ariaLabel,
  value,
  min,
  max,
  step = 1,
  allowDecimal = false,
  onChange,
  className = "",
  disabled = false,
}: DraftNumberInputProps) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commitDraft = () => {
    const parsed = Number(draft);
    const valid =
      draft.trim() !== "" &&
      Number.isFinite(parsed) &&
      (allowDecimal || Number.isSafeInteger(parsed)) &&
      parsed >= min &&
      (max === undefined || parsed <= max);

    if (!valid) {
      setDraft(String(value));
      return;
    }

    const normalized = allowDecimal ? parsed : Math.floor(parsed);
    const formatted = String(normalized);
    setDraft(formatted);
    onChange(formatted);
  };

  return (
    <input
      id={id}
      type="number"
      inputMode={allowDecimal ? "decimal" : "numeric"}
      min={min}
      max={max}
      step={step}
      value={draft}
      disabled={disabled}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commitDraft}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
      }}
      aria-label={ariaLabel}
      className={className}
    />
  );
}
