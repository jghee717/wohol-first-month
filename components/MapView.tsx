"use client";

import { useState } from "react";
import { mapLinks } from "@/lib/maps";
import type { Place } from "@/lib/types";

/** 누르면 구글 지도를 펼친다. 누르기 전에는 구글에 접속하지 않는다 */
export default function MapView({ what, title, place, zoom, note, button = "지도로 보기" }: { what: string; title: string; place: Pick<Place, "ja" | "lat" | "lng" | "pref">; zoom: number; note: string; button?: string }) {
  const [open, setOpen] = useState(false);
  const { href, embed } = mapLinks(what, place, zoom);
  return (
    <div className="map">
      <button type="button" className="main" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "지도 닫기" : button}</button>
      {open && <iframe key={embed} src={embed} title={title} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />}
      <p className="under"><a href={href} target="_blank" rel="noopener noreferrer">구글 지도에서 {title} 열기</a>{note}</p>
    </div>
  );
}
