import type { NumberFieldProps } from "@/types/poker";
import ValidatedNumberInput from "./ValidatedNumberInput";

const INPUT_CLASS = `
  w-24 text-center py-1.5 px-3 rounded-md border outline-none
  bg-gray-50 navy:bg-[#0b0b14]
  border-gray-300 navy:border-slate-800
  text-gray-900 navy:text-slate-100
  focus:border-[#e94560] transition-colors
`;

export default function NumberField({
  id,
  label,
  value,
  min = 0,
  max,
  step,
  blindScale,
  customValues,
  onChange,
}: NumberFieldProps) {
  return (
    <div className="flex justify-between items-center">
      <label
        htmlFor={id}
        className="
        text-sm
        text-gray-600
        navy:text-slate-400"
      >
        {label}
      </label>
      <ValidatedNumberInput
        id={id}
        value={value}
        min={min}
        max={max}
        step={step}
        blindScale={blindScale}
        customValues={customValues}
        onChange={onChange}
        controlLabel={label.replace(/:$/, "")}
        className={INPUT_CLASS}
      />
    </div>
  );
}
