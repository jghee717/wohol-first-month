"use client";

import { useEffect, useState } from "react";
import prefs from "@/data/prefs.json";
import wages from "@/data/wages.json";
import { SOURCES } from "@/data/costs";
import { away, km, signs, yen } from "@/lib/format";
import { failKo, LIMIT } from "@/lib/fail";
import { distanceKm } from "@/lib/geo";
import { JOB_TYPES, jobLinks, matchTypes, postingUrl, zoomFor, type JobType } from "@/lib/jobs";
import type { Place, Posting } from "@/lib/types";
import Fold from "./Fold";
import DualRange, { DISTANCE, kmText } from "./DualRange";
import ItemMap from "./ItemMap";
import MapView from "./MapView";
import PickList from "./PickList";
import Waiting from "./Waiting";

type Got = { pref: number; try: number; data: { checked: string; live: boolean; jobs: Posting[] } | null; /** 못 받은 까닭 */ why?: string };

export default function Jobs({ place, fx, on }: { place: Place; fx: number; on: boolean }) {
  const [dist, setDist] = useState({ lo: 0, hi: DISTANCE.max });
  const [types, setTypes] = useState<JobType[]>([]);
  const [got, setGot] = useState<Got | null>(null);
  const [retry, setRetry] = useState(0);
  const ready = got?.pref === place.pref && got.try === retry;

  // 일자리 탭을 열었을 때만 받는다
  useEffect(() => {
    if (!on || ready) return;
    const ctl = new AbortController();
    let left = false, late = false;
    const limit = setTimeout(() => { late = true; ctl.abort(); }, LIMIT);
    fetch(`/api/jobs?pref=${place.pref}`, { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => setGot({ pref: place.pref, try: retry, data }))
      .catch((e) => { if (!left) setGot({ pref: place.pref, try: retry, data: null, why: failKo(late ? { name: "TimeoutError" } : e, navigator.onLine) }); })
      .finally(() => clearTimeout(limit));
    return () => { left = true; clearTimeout(limit); ctl.abort(); };
  }, [on, ready, place.pref, retry]);

  const pref = prefs[place.pref - 1].ko;
  const wage = wages[place.pref - 1].yen;
  const far = dist.hi === DISTANCE.max;
  const data = ready ? got.data : null;
  const right = matchTypes(data?.jobs ?? [], types).map((j) => ({ ...j, km: distanceKm(place, j) })).sort((a, b) => a.km - b.km);
  const list = right.filter((j) => j.km >= dist.lo && (far || j.km <= dist.hi));
  const named = types.length ? JOB_TYPES.filter((t) => types.includes(t.id)) : [];
  const { links, words } = jobLinks(place, types);
  return (
    <section className="block" id="jobs">
      <h2>{place.ko ?? place.ja} 주변 일자리 찾기</h2>
      <fieldset className="choice">
        <legend>업종 <small className="hint">여러 개 고를 수 있어요</small></legend>
        <div className="opts kinds chips">
          <label><input type="checkbox" checked={!types.length} onChange={() => setTypes([])} />상관없음</label>
          {JOB_TYPES.map((t) => (
            <label key={t.id}><input type="checkbox" checked={types.includes(t.id)} onChange={() => setTypes(types.includes(t.id) ? types.filter((x) => x !== t.id) : [...types, t.id])} />{t.ko}</label>
          ))}
        </div>
      </fieldset>
      <Fold label="거리" value={`${kmText(dist.lo)}부터 ${far ? `${DISTANCE.max}km 넘게` : kmText(dist.hi)}까지`}>
        <DualRange label="거리" {...DISTANCE} value={dist} onChange={setDist} format={kmText} />
      </Fold>

      {!ready && on && <Waiting key={`${place.pref}-${retry}`} text={`${pref} 공고를 불러오고 있어요.`} slow="평소보다 오래 걸리고 있어요. 아래 구인 사이트 링크는 지금 바로 쓸 수 있어요." />}
      {ready && !data && <p className="empty" role="alert">공고를 불러오지 못했어요. {got.why} <button type="button" className="txt" onClick={() => setRetry((n) => n + 1)}>다시 시도</button></p>}
      {data && (
        <PickList key={`${place.lat}-${place.lng}-${types.join()}-${dist.lo}-${dist.hi}`} title="가까운 아르바이트 공고" unit="건" items={list}
          name={(j) => <a href={postingUrl(j.id)} target="_blank" rel="noopener noreferrer">{j.title}</a>} sub={(j) => <><span lang="ja">{j.org}</span><br />{j.st ? `${j.st}${j.min ? ` ${j.by} ${j.min}분` : ""}` : j.city}, {away(j.km, true)}</>}
          cost={(j) => <>{j.unit} <b>{yen({ lo: j.pay[0], hi: j.pay[1] })}</b> <small>({signs({ lo: j.pay[0] * fx, hi: j.pay[1] * fx })})</small></>}
          intro={<p>제목을 누르면 그 공고의 모집 페이지가 열려요. 외국인을 뽑는 구인 사이트 YOLO WORK에 올라온 공고 가운데 일부예요.</p>}
          empty={<p className="empty">{data.jobs.length === 0 ? `${pref}에는 확인한 공고가 없어요.` : right[0] ? `이 거리에는 공고가 없어요. 가장 가까운 공고는 ${km(right[0].km)} 떨어져 있어요.` : `${pref}에는 고른 업종의 공고가 없어요. 상관없음을 고르면 ${data.jobs.length}건을 볼 수 있어요.`} 아래 다른 구인 사이트에서도 찾아보세요.</p>}>
          {(j) => (
            <>
              <p className="what">{[j.level && `일본어 ${j.level.replace(/^일본어 /, "")}`, j.novice && "경험 없어도 됨", j.wh && "워킹홀리데이 가능"].filter(Boolean).join(", ") || "지원 조건은 공고에서 확인"}{j.unit === "시급" && j.pay[0] < wage && <><br />{pref} 최저임금 {wage.toLocaleString("ko-KR")}엔보다 낮게 적혀 있어요. 지금 시급을 물어보세요.</>}</p>
              <ItemMap q={`${j.lat},${j.lng}`} title={j.st ?? j.city ?? j.title} detail={<dl>
                {j.cat && <div><dt>업종</dt><dd>{j.cat}</dd></div>}
                <div><dt>위치</dt><dd>{[j.city, j.st && `${j.st}${j.min ? ` ${j.by} ${j.min}분` : ""}`].filter(Boolean).join(", ")}</dd></div>
                {(j.hours || j.days) && <div><dt>시간</dt><dd>{[j.hours, j.days].filter(Boolean).join(", ")}</dd></div>}
              </dl>}>
                <a href={postingUrl(j.id)} target="_blank" rel="noopener noreferrer" aria-label={`${j.title} 모집 페이지 열기`}>모집 페이지</a>
              </ItemMap>
            </>
          )}
        </PickList>
      )}
      {data && data.jobs.length > 0 && <p className="under">출처 <a className="src" href="https://work.yolo-japan.com/ko/jobs" target="_blank" rel="noopener noreferrer">YOLO WORK</a>, {data.checked} 확인. {data.live ? "내려간 공고는 하루 한 번 목록에서 빼요." : "그 뒤에 마감된 공고가 있을 수 있어요."} 워홀 비자로 지원할 수 있는지는 모집 페이지에서 확인하세요.</p>}

      <h3 className="sub">다른 구인 사이트에서 더 찾기</h3>
      <p className="words">검색어 <span lang="ja">{words}</span></p>
      <ul className="links">
        {links.map((l) => <li key={l.name}><a href={l.href} target="_blank" rel="noopener noreferrer"><b>{l.name}</b> <span>{l.ja}</span></a><small>{l.note}</small></li>)}
      </ul>
      {named.length > 0 && <MapView what={named.map((t) => t.ja).join(" OR ")} title={`${place.ko ?? place.ja} ${named.map((t) => t.ko).join(", ")}`} place={place} zoom={zoomFor(dist.hi)}
        note=". 가게 위치예요. 지금 사람을 뽑는지는 공고에서 확인하세요." />}
      <p className="warn"><b>유흥업소에서는 일할 수 없어요.</b> 워킹홀리데이 비자로 바, 카바레, 스낵, 파친코 같은 풍속영업 업소에서 일하면 강제퇴거 사유가 돼요. 청소나 설거지 일이라도 업소 종류를 먼저 확인하세요. <a className="src" href={SOURCES.noBar.url} target="_blank" rel="noopener noreferrer">일본 외무성</a></p>
    </section>
  );
}
