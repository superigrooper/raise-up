"use client";

import { useEffect, useState } from "react";

interface ValidatedNumberInputProps {
  id?: string;
  value: number;
  min: number;
  max?: number;
  onChange: (value: number) => void;
  className?: string;
  disabled?: boolean;
}

export default function ValidatedNumberInput({
  id,
  value,
  min,
  max,
  onChange,
  className,
  disabled = false,
}: ValidatedNumberInputProps) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = () => {
    const parsed = Number(draft);
    const isValid =
      draft.trim() !== "" &&
      Number.isFinite(parsed) &&
      Number.isInteger(parsed) &&
      parsed >= min && (max === undefined || parsed <= max);

    if (!isValid) {
      setDraft(String(value));
      return;
    }

    onChange(parsed);
  };

  return (
    <input
      id={id}
      type="number"
      min={min}
      max={max}
      step={1}
      value={draft}
      disabled={disabled}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
      }}
      className={className}
    />
  );
}
