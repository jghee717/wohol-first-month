"use client";

import { useState } from "react";
import data from "@/data/classes.json";
import prefs from "@/data/prefs.json";
import { SOURCES, cityByPref } from "@/data/costs";
import { away, km, withWon } from "@/lib/format";
import { distanceKm } from "@/lib/geo";
import type { ClassRoom, Place } from "@/lib/types";
import { classFee } from "@/lib/picked";
import Fold from "./Fold";
import DualRange, { DISTANCE, kmText } from "./DualRange";
import GoTo from "./GoTo";
import ItemMap from "./ItemMap";
import PickList from "./PickList";
import Week from "./Week";

const all = data as ClassRoom[];
const LIST = {
  tokyo: { text: "도쿄 23구와 다마 지역 전체 목록", url: SOURCES.classTokyo.url, name: "도쿄일본어교실사이트" },
  osaka: { text: "오사카시 밖에서 운영하는 교실 목록", url: "https://www.city.osaka.lg.jp/kyoiku/cmsfiles/contents/0000467/467220/kyousitu02_202611.pdf", name: "오사카시" },
  fukuoka: { text: "후쿠오카현 전체 목록", url: SOURCES.classFukuoka.url, name: "후쿠오카현" },
} as const;
const ONLINE = [
  { name: "이로도리 (いろどり)", url: "https://www.irodori.jpf.go.jp/", by: "일본국제교류기금. 생활 일본어 교재와 음성" },
  { name: "NHK 일본말 첫걸음", url: "https://www3.nhk.or.jp/nhkworld/lesson/ko/", by: "NHK WORLD. 한국어로 배우는 음성 강좌" },
  { name: "쓰나히로 (つなひろ)", url: "https://tsunagarujp.mext.go.jp/", by: "일본 문부과학성. 장면별 동영상" },
];

export default function Classes({ place, fx, picked, onPick, onGo }: { place: Place; fx: number; picked: ClassRoom[]; onPick: (c: ClassRoom[]) => void; onGo: (pref: number) => void }) {
  const [dist, setDist] = useState({ lo: 0, hi: DISTANCE.max });
  const city = cityByPref(place.pref);
  const sorted = city ? all.filter((c) => c.city === city.slug).map((c) => ({ ...c, km: distanceKm(place, c) })).sort((a, b) => a.km - b.km) : [];
  const within = sorted.filter((c) => c.km >= dist.lo && (dist.hi === DISTANCE.max || c.km <= dist.hi));
  const upto = dist.hi === DISTANCE.max ? `${DISTANCE.max}km 넘게` : kmText(dist.hi);
  return (
    <section className="block" id="classes">
      <PickList key={`${place.pref}-${place.lat}-${place.lng}-${dist.lo}-${dist.hi}`} title="가까운 지역 일본어교실" items={within} picked={picked.map((c) => c.id)}
        onPick={(ids) => onPick(ids.map((id) => all.find((c) => c.id === id)!))} onClear={() => onPick([])}
        name={(c) => <span lang="ja">{c.name}</span>} sub={(c) => <>{c.station.replace(/ \(지도상.*\)$/, "")}, {away(c.km, c.approx)}</>}
        cost={(c) => <b className="txt-cost">{classFee(c).jpy ? withWon(c.fee, fx) : "요금 표기 없음"}</b>}
        pic={(c) => <Week when={c.when} />}
        intro={<>
          <p>지자체와 국제교류협회가 안내하는 자원봉사 교실이에요. 무료이거나 회당 몇백 엔이에요. 체크하면 요금이 영수증에 들어가요.</p>
          {city?.slug === "osaka" && (
            <p className="warn"><b>오사카시가 직접 운영하는 교실은 워홀로 참가할 수 없어요.</b> 시 안내에 여행과 워킹홀리데이는 참가할 수 없다고 적혀 있어서 목록에서 뺐어요. 아래는 다른 단체가 운영하는 교실이에요. <a className="src" href={SOURCES.classOsakaCity.url} target="_blank" rel="noopener noreferrer">오사카시 교육위원회</a></p>
          )}
          {city && <Fold label="거리" value={`${kmText(dist.lo)}부터 ${upto}까지`}>
            <DualRange label="거리" {...DISTANCE} value={dist} onChange={setDist} format={kmText} />
          </Fold>}
        </>}
        empty={city
          ? <p className="empty">이 거리에는 확인한 교실이 없어요.{sorted[0] ? ` 가장 가까운 곳은 ${sorted[0].name}, ${km(sorted[0].km)} 떨어져 있어요.` : ""} 아래 공식 목록에는 더 많은 교실이 있어요.</p>
          : <p className="empty">{prefs[place.pref - 1].ko}의 교실은 아직 확인하지 못했어요. <a href={`https://www.google.com/maps/search/${encodeURIComponent(`${place.ja} 日本語教室 国際交流協会`)}`} target="_blank" rel="noopener noreferrer">지도에서 국제교류협회 교실 찾기</a><GoTo to={[13, 27, 40]} onGo={onGo} /></p>}>
        {(c) => (
          <>
            <p className="what">{c.when}<br />{c.learn}</p>
            <ItemMap q={c.address ?? `${c.place} ${prefs[c.city === "tokyo" ? 12 : c.city === "osaka" ? 26 : 39].ja}`} title={c.name} detail={<dl>
              <div><dt>장소</dt><dd><span lang="ja">{c.place}</span><br />{c.station}</dd></div>
              <div><dt>조건</dt><dd>{c.cond}</dd></div>
              <div><dt>확인</dt><dd>{c.checked}</dd></div>
            </dl>}>
              <a href={c.url} target="_blank" rel="noopener noreferrer" aria-label={`${c.name} 공식 안내`}>공식 안내</a>
            </ItemMap>
          </>
        )}
      </PickList>
      {city && <p className="under">{LIST[city.slug].text}: <a className="src" href={LIST[city.slug].url} target="_blank" rel="noopener noreferrer">{LIST[city.slug].name}</a> 쉬는 날과 모집 여부는 가기 전에 확인하세요.</p>}
      <h3 className="sub">집에서 무료로 배우기</h3>
      <ul className="links">{ONLINE.map((o) => <li key={o.url}><a href={o.url} target="_blank" rel="noopener noreferrer"><b>{o.name}</b></a><small>{o.by}</small></li>)}</ul>
    </section>
  );
}
