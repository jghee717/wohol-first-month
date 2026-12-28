"use client";

import { useEffect, useState } from "react";
import { SOURCES } from "@/data/costs";
import { km } from "@/lib/format";
import { JOB_TYPES, jobLinks, zoomFor, type JobType, type JpLevel } from "@/lib/jobs";
import type { NearStation, Place } from "@/lib/types";
import DualRange, { DISTANCE, kmText } from "./DualRange";
import { Choice } from "./Calculator";
import MapView from "./MapView";

export default function Jobs({ place }: { place: Place }) {
  const [dist, setDist] = useState({ lo: 0, hi: 1 });
  const [type, setType] = useState<JobType>("conv");
  const [level, setLevel] = useState<JpLevel>("beginner");
  const [near, setNear] = useState<{ key: string; list: NearStation[] | null }>({ key: "", list: null });
  const [spot, setSpot] = useState<{ key: string; ja: string } | null>(null);
  const [retry, setRetry] = useState(0);
  const key = `${place.lat},${place.lng},${retry}`;

  useEffect(() => {
    const ctl = new AbortController();
    fetch("/api/near", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lat: place.lat, lng: place.lng, radius: DISTANCE.max }), signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setNear({ key, list: d.stations }))
      .catch(() => { if (!ctl.signal.aborted) setNear({ key, list: null }); });
    return () => ctl.abort();
  }, [place.lat, place.lng, key]);

  const ready = near.key === key;
  const inRange = near.list?.filter((s) => s.km >= dist.lo && s.km <= dist.hi) ?? [];
  const list = inRange.slice(0, 12);
  const station = spot?.key === key ? list.find((s) => s.ja === spot.ja) : undefined;
  const chosen = station?.ja;
  const job = JOB_TYPES.find((t) => t.id === type)!;
  const { links, words } = jobLinks(place, type, level, chosen);
  return (
    <section className="block" id="jobs">
      <h2>{place.ko ?? place.ja} 주변 일자리 찾기</h2>
      <p>공고는 매일 바뀌어서 여기에 옮겨 적지 않아요. 조건이 들어간 공식 검색 화면을 열어 드려요.</p>
      <DualRange label="거리" {...DISTANCE} value={dist} onChange={setDist} format={kmText}>
        <p className="picked"><b>{kmText(dist.lo)}</b>부터 <b>{kmText(dist.hi)}</b>까지</p>
      </DualRange>
      <Choice<JobType> label="업종" value={type} onChange={setType} options={JOB_TYPES.map((t) => ({ v: t.id, t: t.ko }))} />
      <Choice<JpLevel> label="일본어" value={level} onChange={setLevel} options={[{ v: "beginner", t: "초급" }, { v: "middle", t: "중급" }]} />
      <div className="choice">
        <span className="lg">{kmText(dist.lo)}~{kmText(dist.hi)}에 있는 역 <small>고르면 그 역 이름으로 찾아요</small></span>
        {!ready && <p className="under">가까운 역을 찾고 있어요.</p>}
        {ready && near.list === null && <p className="under">역을 불러오지 못했어요. <button type="button" className="txt" onClick={() => setRetry((n) => n + 1)}>다시 시도</button></p>}
        {ready && near.list && !list.length && <p className="under">이 거리에 역이 없어요. 범위를 넓혀 보세요.</p>}
        {ready && !!list.length && (
          <div className="opts">
            {list.map((s) => (
              <button key={s.ja} type="button" aria-pressed={chosen === s.ja} onClick={() => setSpot(chosen === s.ja ? null : { key, ja: s.ja })}>{s.ko ?? s.ja} <small>{km(s.km)}</small></button>
            ))}
          </div>
        )}
        {ready && inRange.length > list.length && <p className="under">가까운 12곳만 보여요. 더 먼 역은 최소 거리를 올려 보세요.</p>}
      </div>
      <p className="words">검색어 <span lang="ja">{words}</span></p>
      <p className="under">나온 공고가 적으면 검색 화면에서 역 이름이나 外国人歓迎을 지우고 다시 찾아보세요.</p>
      <ul className="links">
        {links.map((l) => <li key={l.name}><a href={l.href} target="_blank" rel="noopener noreferrer"><b>{l.name}</b> <span>{l.ja}</span></a><small>{l.note}</small></li>)}
      </ul>
      <MapView what={job.ja} title={`${station ? station.ko ?? station.ja : place.ko ?? place.ja} ${job.ko}`} place={station ? { ...station, pref: place.pref } : place} zoom={zoomFor(dist.hi)}
        note=". 가게 위치예요. 지금 사람을 뽑는지는 위의 구인 사이트에서 확인하세요." />
      <p className="warn"><b>유흥업소에서는 일할 수 없어요.</b> 워킹홀리데이 비자로 바, 카바레, 스낵, 파친코 같은 풍속영업 업소에서 일하면 강제퇴거 사유가 돼요. 청소나 설거지 일이라도 업소 종류를 먼저 확인하세요. <a className="src" href={SOURCES.noBar.url} target="_blank" rel="noopener noreferrer">일본 외무성</a></p>
    </section>
  );
}
