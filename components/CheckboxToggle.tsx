"use client";

/**
 * A big tappable toggle backed by a real checkbox (CR4) — same selected/unselected look as
 * ChipToggle, but a native form control underneath for keyboard and screen-reader semantics.
 * min 44px tap target per design.md.
 */
export default function CheckboxToggle({
  label,
  selected,
  onChange,
}: {
  label: string;
  selected: boolean;
  onChange: () => void;
}) {
  return (
    <label
      className={`flex min-h-[44px] cursor-pointer items-center justify-center rounded-md border-[1.5px] px-3.5 text-center text-[14px] font-bold transition-colors has-[:checked]:border-blue-700 has-[:checked]:bg-blue-700 has-[:checked]:text-white ${
        selected ? "border-blue-700 bg-blue-700 text-white" : "border-line bg-white text-ink"
      }`}
    >
      <input type="checkbox" checked={selected} onChange={onChange} className="sr-only" />
      {label}
    </label>
  );
}
