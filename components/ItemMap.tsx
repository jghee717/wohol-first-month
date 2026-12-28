"use client";

import { useState } from "react";

/** 항목 하나의 위치. 누르기 전에는 구글에 접속하지 않는다 */
export default function ItemMap({ q, title }: { q: string; title: string }) {
  const [open, setOpen] = useState(false);
  const embed = `https://maps.google.com/maps?${new URLSearchParams({ q, z: "16", hl: "ko", output: "embed" })}`;
  return (
    <div className="spot">
      <button type="button" aria-expanded={open} aria-label={`${title} ${open ? "지도 닫기" : "지도로 보기"}`} onClick={() => setOpen(!open)}>{open ? "지도 닫기" : "지도로 보기"}</button>
      {open && <>
        <iframe src={embed} title={`${title} 지도`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
        <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`} target="_blank" rel="noopener noreferrer">구글 지도에서 열기</a>
      </>}
    </div>
  );
}
