"use client";

import type { Range } from "@/data/costs";

type Props = { label: string; min: number; max: number; step: number; value: Range; onChange: (r: Range) => void; format: (n: number) => string; children?: React.ReactNode };

/** 최소와 최대를 함께 고르는 막대. 두 값은 서로를 넘지 않는다 */
export default function DualRange({ label, min, max, step, value, onChange, format, children }: Props) {
  const at = (n: number) => ((Math.min(max, Math.max(min, n)) - min) / (max - min)) * 100;
  return (
    <fieldset className="choice">
      <legend>{label}</legend>
      {children}
      <div className="dual">
        <i style={{ left: `${at(value.lo)}%`, right: `${100 - at(value.hi)}%` }} />
        <input type="range" aria-label={`${label} 최소`} aria-valuetext={format(value.lo)} min={min} max={max} step={step} value={value.lo}
          style={{ zIndex: at(value.lo) > 50 ? 3 : 2 }} onChange={(e) => onChange({ lo: Math.min(Number(e.target.value), value.hi), hi: value.hi })} />
        <input type="range" aria-label={`${label} 최대`} aria-valuetext={format(value.hi)} min={min} max={max} step={step} value={value.hi}
          style={{ zIndex: 2 }} onChange={(e) => onChange({ lo: value.lo, hi: Math.max(Number(e.target.value), value.lo) })} />
      </div>
    </fieldset>
  );
}
export const DISTANCE = { min: 0, max: 10, step: 0.5 };
export const kmText = (n: number) => (n === 0 ? "0km" : `${n}km`);
