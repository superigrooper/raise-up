"use client";

import { useEffect, useState } from "react";

interface ValidatedNumberInputProps {
  id?: string;
  value: number;
  min: number;
  step?: number;
  onChange: (value: number) => void;
  className?: string;
  disabled?: boolean;
}

export default function ValidatedNumberInput({
  id,
  value,
  min,
  step = 1,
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
      parsed >= min &&
      (step === 1
        ? Number.isInteger(parsed)
        : Math.abs((parsed - min) / step - Math.round((parsed - min) / step)) < 1e-8);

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
      step={step}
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
