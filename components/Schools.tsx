"use client";

import data from "@/data/schools.json";
import prefs from "@/data/prefs.json";
import { km, yenWon } from "@/lib/format";
import { distanceKm } from "@/lib/geo";
import { SCHOOL_MONTHS, schoolFee } from "@/lib/picked";
import type { Place, School } from "@/lib/types";
import GoTo from "./GoTo";
import ItemMap from "./ItemMap";
import PickList from "./PickList";

const all = data.list as unknown as School[];

export default function Schools({ place, fx, picked, onPick, onGo, children }: { place: Place; fx: number; picked: School[]; onPick: (s: School[]) => void; onGo: (pref: number) => void; children?: React.ReactNode }) {
  const items = all.filter((s) => s.pref === place.pref).map((s) => ({ ...s, km: distanceKm(place, s) })).sort((a, b) => a.km - b.km);
  return (
    <section className="block" id="schools">
      <PickList key={`${place.pref}-${place.lat}-${place.lng}`} title="가까운 어학원 (유료)" items={items} picked={picked.map((s) => s.id)}
        onPick={(ids) => onPick(ids.map((id) => all.find((s) => s.id === id)!))} onClear={() => onPick([])}
        name={(s) => <span lang="ja">{s.name}</span>} side={(s) => `${s.approx ? "동네 기준 " : ""}${km(s.km)}`}
        intro={<p>일본 문부과학성이 인정한 일본어학교예요. 체크하면 {SCHOOL_MONTHS}개월 학비가 영수증에 들어가요.</p>}
        empty={<p className="empty">{prefs[place.pref - 1].ko}에는 문부과학성이 인정한 일본어학교가 아직 목록에 없어요.<GoTo to={[13, 27, 40]} onGo={onGo} /></p>}>
        {(s) => {
          const fee = schoolFee(s);
          return (
            <>
              <dl>
                <div><dt>학비</dt><dd>{fee && s.fee ? <>{SCHOOL_MONTHS}개월 {yenWon(fee, fx)}</> : "학교에 확인 필요"}</dd></div>
                <div><dt>위치</dt><dd lang="ja">{s.address}</dd></div>
              </dl>
              <ItemMap q={`${s.name} ${s.address}`} title={s.name} />
              <p className="under"><a className="src" href={s.url} target="_blank" rel="noopener noreferrer">문부과학성 학교 정보</a> {data.checked} 확인</p>
            </>
          );
        }}
      </PickList>
      <p className="under">학비는 1~2년 정규 과정의 전체 학비를 개월로 나눠 {SCHOOL_MONTHS}개월로 계산한 추정이에요. 정규 과정은 대부분 유학 비자용이라, 워홀로 짧게 다닐 수 있는 반과 그 학비는 학교에 물어보세요.</p>
      {children}
    </section>
  );
}
