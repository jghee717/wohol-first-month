"use client";

import { useId, useState } from "react";

/** 목록 한 칸의 버튼 줄. children은 같은 줄에 놓을 링크, detail은 펼쳐 보는 내용. 지도를 누르기 전에는 구글에 접속하지 않는다 */
export default function ItemMap({ q, title, detail, children }: { q: string; title: string; detail?: React.ReactNode; children?: React.ReactNode }) {
  const [map, setMap] = useState(false);
  const [more, setMore] = useState(false);
  const id = useId();
  const embed = `https://maps.google.com/maps?${new URLSearchParams({ q, z: "16", hl: "ko", output: "embed" })}`;
  return (
    <div className="spot">
      <div className="look">
        {children}
        <button type="button" aria-expanded={map} aria-label={`${title} ${map ? "지도 닫기" : "지도로 보기"}`} onClick={() => setMap(!map)}>{map ? "지도 닫기" : "지도"}</button>
        {detail && <button type="button" className="det" aria-expanded={more} aria-controls={id} aria-label={`${title} ${more ? "접기" : "자세히 보기"}`} onClick={() => setMore(!more)}>{more ? "접기" : "자세히"}</button>}
      </div>
      {map && <>
        <iframe src={embed} title={`${title} 지도`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
        <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`} target="_blank" rel="noopener noreferrer">구글 지도에서 열기</a>
      </>}
      {detail && <div id={id} className="detail" hidden={!more}>{detail}</div>}
    </div>
  );
}
