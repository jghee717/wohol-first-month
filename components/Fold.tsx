"use client";

import { useId, useState } from "react";

/** 지금 고른 값을 버튼에 보여 주고, 누르면 조절 막대를 펼친다 */
export default function Fold({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="fold">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}><span>{label}</span><b>{value}</b><i aria-hidden="true">{open ? "접기" : "바꾸기"}</i></button>
      <div id={id} hidden={!open}>{children}</div>
    </div>
  );
}
