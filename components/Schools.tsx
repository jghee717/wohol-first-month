"use client";

import data from "@/data/schools.json";
import prefs from "@/data/prefs.json";
import { away, signs, yen } from "@/lib/format";
import { distanceKm } from "@/lib/geo";
import { SCHOOL_MONTHS, schoolFee } from "@/lib/picked";
import type { Place, School } from "@/lib/types";
import GoTo from "./GoTo";
import ItemMap from "./ItemMap";
import PickList from "./PickList";

const LEVEL: Record<string, string> = { A2: "초급", B1: "중급", B2: "중상급", C1: "상급" };
const term = (m: number) => [Math.floor(m / 12) && `${Math.floor(m / 12)}년`, m % 12 && `${m % 12}개월`].filter(Boolean).join(" ");
/** 공식 과정 이름, 기간, 목표 수준을 한 줄로 */
export function learnText({ tags, months: [lo, hi], goal }: School["learn"]) {
  const top = goal.at(-1);
  return `${tags.join(", ")}. ${lo === hi ? term(lo) : `${term(lo)}~${term(hi)}`} 과정${top ? `, 목표는 ${LEVEL[top]}(${top})` : ""}`;
}

export const SCHOOLS = data.list as unknown as School[];

export default function Schools({ place, fx, picked, onPick, onGo, children }: { place: Place; fx: number; picked: School[]; onPick: (s: School[]) => void; onGo: (pref: number) => void; children?: React.ReactNode }) {
  const items = SCHOOLS.filter((s) => s.pref === place.pref).map((s) => ({ ...s, km: distanceKm(place, s) })).sort((a, b) => a.km - b.km);
  return (
    <section className="block" id="schools">
      <PickList key={`${place.pref}-${place.lat}-${place.lng}`} title="가까운 어학원 (유료)" items={items} picked={picked.map((s) => s.id)}
        onPick={(ids) => onPick(ids.map((id) => SCHOOLS.find((s) => s.id === id)!))} onClear={() => onPick([])}
        name={(s) => <span lang="ja">{s.name}</span>} sub={(s) => away(s.km, s.approx)}
        cost={(s) => { const fee = schoolFee(s); return fee && s.fee ? <>{SCHOOL_MONTHS}개월 <b>{yen(fee)}</b> <small>({signs({ lo: fee.lo * fx, hi: fee.hi * fx })})</small></> : <b className="txt-cost">학비는 학교에 확인</b>; }}
        intro={<p>일본 문부과학성이 인정한 일본어학교예요. 체크하면 {SCHOOL_MONTHS}개월 학비가 영수증에 들어가요. 듣기, 읽기, 말하기, 쓰기를 모두 배우고 B2는 JLPT N2 안팎이에요.</p>}
        empty={<p className="empty">{prefs[place.pref - 1].ko}에는 문부과학성이 인정한 일본어학교가 아직 목록에 없어요.<GoTo to={[13, 27, 40]} onGo={onGo} /></p>}>
        {(s) => (
          <>
            <p className="what">{learnText(s.learn)}</p>
            <ItemMap q={`${s.name} ${s.address}`} title={s.name} detail={<dl>
              <div><dt>영문</dt><dd lang="en">{s.en}</dd></div>
              <div><dt>주소</dt><dd lang="ja">{s.address}</dd></div>
              <div><dt>확인</dt><dd>문부과학성, {data.checked}</dd></div>
            </dl>}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={`${s.name} 문부과학성 학교 정보`}>학교 정보</a>
            </ItemMap>
          </>
        )}
      </PickList>
      <p className="under">학비는 1~2년 정규 과정의 전체 학비를 개월로 나눠 {SCHOOL_MONTHS}개월로 계산한 추정이에요. 정규 과정은 대부분 유학 비자용이라, 워홀로 짧게 다닐 수 있는 반과 그 학비는 학교에 물어보세요.</p>
      {children}
    </section>
  );
}
