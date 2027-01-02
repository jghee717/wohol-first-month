"use client";

import data from "@/data/homes.json";
import prefs from "@/data/prefs.json";
import type { Range } from "@/data/costs";
import { HOME_KO, homeTypes, type Housing } from "@/lib/calc";
import { MONTH, tearKo } from "@/lib/days";
import { away, signs, yen, yenWon } from "@/lib/format";
import { distanceKm } from "@/lib/geo";
import type { Home, Place } from "@/lib/types";
import GoTo from "./GoTo";
import ItemMap from "./ItemMap";
import PickList from "./PickList";
import Tatami from "./Tatami";
import { TATAMI } from "@/lib/tatami";

const all = data as unknown as Home[];
const sizeText = ([lo, hi]: [number, number]) => (Math.round(lo) === Math.round(hi) ? `${Math.round(lo)}㎡` : `${Math.round(lo)}~${Math.round(hi)}㎡`);
const r = ([lo, hi]: [number, number]): Range => ({ lo, hi });

export default function Homes({ place, housing, only, fx, stay, long, onLong, onLay, picked, onPick, onGo }: { place: Place; housing: Housing; only: Range | null; fx: number; /** 이 돈을 들고 그 집에 들어가면 며칠째에 지갑이 비는지 */ stay: { krw: number; of: (h: Home) => number | null }; /** 오래 버티는 순으로 보기 */ long: boolean; onLong: (v: boolean) => void; /** 이 집의 방을 내 방 바닥에 깔기 */ onLay: (h: Home) => void; picked: Home[]; onPick: (h: Home[]) => void; onGo: (pref: number) => void }) {
  const types = homeTypes(housing), both = types.length > 1;
  const ko = both ? "집" : HOME_KO[types[0]];
  const kind = all.filter((h) => types.includes(h.type));
  const pref = prefs[place.pref - 1].ko;
  const here = kind.filter((h) => h.pref === place.pref);
  const none = here.length > 0 && types.filter((t) => !here.some((h) => h.type === t));
  const fits = here.filter((h) => !only || (h.rent[0] <= only.hi && h.rent[1] >= only.lo))
    .map((h) => ({ ...h, km: distanceKm(place, h), day: stay.of(h) ?? 999 })).sort((a, b) => (long ? b.day - a.day : 0) || a.km - b.km);
  // 들고 갈 돈으로 첫 달을 넘기는 집
  const ok = fits.filter((h) => h.day > MONTH).length, man = `${Math.round(stay.krw / 10_000)}만 원`;
  // 목록이 많은 현 세 곳
  const count = (n: number) => kind.filter((h) => h.pref === n).length;
  const most = [...new Set(kind.map((h) => h.pref))].sort((a, b) => count(b) - count(a)).slice(0, 3);
  return (
    <section className="block" id="homes">
      <PickList key={`${housing}-${place.pref}-${place.lat}-${place.lng}-${long}`} order={long ? "오래 버티는 순" : "가까운 순"} title={`${long ? "오래 버티는" : "가까운"} ${ko}`} items={fits} picked={picked.map((h) => h.id)}
        onPick={(ids) => onPick(ids.map((id) => all.find((h) => h.id === id)!))} onClear={() => onPick([])}
        name={(h) => h.ko ?? <span lang="ja">{h.name}</span>} sub={(h) => <>{both && <b>{HOME_KO[h.type]}</b>}{h.st}{h.walk ? ` 걸어서 ${h.walk}분` : ""}, {away(h.km, h.approx)}</>}
        cost={(h) => <>월 <b>{yen(r(h.rent))}</b> <small>({signs({ lo: h.rent[0] * fx, hi: h.rent[1] * fx })})</small><span className="stay">{man}이면 <b>{tearKo(h.day === 999 ? null : h.day)}</b> {h.day === 999 ? "버텨요" : "비어요"}</span></>}
        pic={(h) => h.size && <button type="button" className="laypic" onClick={() => onLay(h)} aria-label={`${h.ko ?? h.name} 방을 내 방 바닥에 깔아 보기`}><Tatami size={h.size[0]} /><span>바닥에 깔기</span></button>}
        intro={fits.length > 0 && <><p>{fits.length}곳 가운데 {man}으로 첫 달을 넘기는 집은 <b className="found-n">{ok}곳</b>이에요. 체크하면 그 집으로 영수증을 다시 계산해요.</p><button type="button" className="txt" aria-pressed={long} onClick={() => onLong(!long)}>{long ? "가까운 순으로 보기" : "오래 버티는 순으로 보기"}</button></>}
        empty={here.length > 0
          ? <p className="empty">정한 월세에 맞는 집이 목록에 없어요. 월세 범위를 넓혀 보세요.</p>
          : <p className="empty">{pref} {ko}{ko === "쉐어하우스" ? "는" : "은"} 아직 확인한 목록이 없어요. 아래 지도로 보기에서 찾거나, 목록이 많은 곳을 먼저 보세요.<GoTo to={most} onGo={onGo} /></p>}>
        {(h) => (
          <ItemMap q={h.approx ? `BORDERLESS HOUSE ${h.name}` : `${h.lat},${h.lng}`} title={h.ko ?? h.name} detail={<>
            <dl>
              <div><dt>관리비</dt><dd>{yenWon(r(h.common), fx)}</dd></div>
              <div><dt>입주비</dt><dd>{yenWon(r(h.once), fx)}{h.long && ", 보증회사 이용료 별도"}</dd></div>
              {h.addr && <div><dt>주소</dt><dd lang="ja">{h.addr}</dd></div>}
              {(h.layout || h.size) && <div><dt>구조</dt><dd>{[h.layout?.join(", "), h.size && sizeText(h.size)].filter(Boolean).join(", ")}</dd></div>}
              <div><dt>조건</dt><dd>{[h.foreign ? "외국인 입주 가능" : "외국인 입주는 문의 필요", h.furnished ? "가구 있음" : "가구 없음", h.term && `${h.term}년 계약`].filter(Boolean).join(", ")}</dd></div>
            </dl>
            <p className="under"><a className="src" href={h.url} target="_blank" rel="noopener noreferrer">{h.by}</a> {h.checked} 확인</p>
          </>}>
              <a href={h.photo ? `${h.url}#${h.photo}` : h.url} target="_blank" rel="noopener noreferrer" aria-label={`${h.ko ?? h.name} 사진 보기, ${h.by} 사이트`}>사진</a>
              {h.plan && <a href={`${h.url}#${h.plan}`} target="_blank" rel="noopener noreferrer" aria-label={`${h.ko ?? h.name} 도면 보기, ${h.by} 사이트`}>도면</a>}
          </ItemMap>
        )}
      </PickList>
      {none && none.length > 0 && <p className="under">{pref} {none.map((t) => HOME_KO[t]).join(", ")} 목록은 아직 없어요. 아래 지도로 보기에서 찾아보세요.</p>}
      {here.length > 0 && <p className="under">여러 곳을 체크하면 가장 싼 값부터 비싼 값까지 나와요. 그림은 가장 작은 방의 넓이를 다다미(1장 {TATAMI}㎡)로 나눈 것이에요. 사진과 도면은 집을 빌려주는 회사 사이트에서 열려요. 업체 공개 페이지에 적힌 방 전체의 금액이라, 지금 빈방이 있는지는 업체에서 확인하세요. {pref}의 모든 집이 아니라 {housing === "oneroom" ? "오크하우스 사이트" : "오크하우스와 보더리스 하우스"}에서 확인한 곳만 있어요.</p>}
    </section>
  );
}
