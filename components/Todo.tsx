"use client";

import { useEffect, useState } from "react";
import { SOURCES, type SourceId } from "@/data/costs";
import { placeZoom } from "@/lib/maps";
import type { Place } from "@/lib/types";
import MapView from "./MapView";

type Item = { id: string; t: string; d: string; bring?: string; src: SourceId[] };
const ARRIVE: Item[] = [
  { id: "card", t: "공항에서 재류카드 받기", d: "신치토세, 센다이, 나리타, 하네다, 주부, 간사이, 고베, 히로시마, 후쿠오카, 나하 공항에서는 입국할 때 바로 줘요. 다른 공항으로 들어가면 전입신고를 한 뒤 집으로 와요. 만 16세 이상은 늘 들고 다녀야 해요.", src: ["airport", "guide"] },
  { id: "address", t: "전입신고", d: "살 집이 정해지면 14일 안에 구청이나 시청에 신고해요. 휴대폰과 은행에 필요한 주소가 이때 재류카드에 적혀요.", bring: "재류카드", src: ["guide"] },
  { id: "nhi", t: "국민건강보험 가입", d: "직장 건강보험이 없으면 구청이나 시청에서 가입해요. 소득에 따라 보험료가 줄기도 해요.", bring: "재류카드", src: ["guide"] },
  { id: "pension", t: "국민연금 가입", d: "만 20세부터 59세까지는 가입해야 해요. 소득이 적으면 같은 창구에서 면제나 납부유예를 신청할 수 있어요.", bring: "재류카드", src: ["guide", "pensionExempt"] },
  { id: "number", t: "마이넘버카드 신청", d: "전입신고 때 함께 신청할 수 있고, 처음은 무료예요. 그때 못 하면 신청서가 집으로 와요.", src: ["guide"] },
  { id: "phone", t: "휴대폰 개통", d: "계약할 때 본인 확인을 하고, 요금 낼 방법이 있어야 해요. 대신 계약해 주겠다는 사람에게 신분증을 맡기지 마세요.", bring: "재류카드, 신용카드나 일본 은행 카드·통장", src: ["guide"] },
  { id: "bank", t: "은행 계좌 만들기", d: "현금카드는 나중에 집으로 와요. 은행마다 조건이 달라서 가기 전에 확인하세요.", bring: "재류카드, 도장(사인으로 되는 곳도 있음), 사원증이나 학생증", src: ["guide"] },
];
const LEAVE: Item[] = [
  { id: "moveout", t: "전출신고", d: "일본을 떠나기 전에 살던 곳의 구청이나 시청에 신고해요.", src: ["guide"] },
  { id: "close", t: "은행 계좌 해지", d: "더 쓰지 않는 계좌는 떠나기 전에 해지해요.", src: ["guide"] },
  { id: "refund", t: "낸 연금 돌려받기 (탈퇴일시금)", d: "연금을 6개월 이상 냈다면 출국한 뒤 2년 안에 청구할 수 있어요. 안 낸 기간은 세지 않아요. 다른 조건도 있으니 떠나기 전에 공식 안내를 확인하세요.", src: ["refund"] },
];
const KEY = "wohol.todo";

export default function Todo({ place }: { place: Place }) {
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    // 서버가 그린 첫 화면과 맞춘 뒤에 불러온다
    queueMicrotask(() => {
      try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); if (Array.isArray(v)) setDone(v.filter((x) => typeof x === "string")); } catch { /* 저장이 막혀 있으면 빈 목록 */ }
    });
  }, []);
  function toggle(id: string) {
    const next = done.includes(id) ? done.filter((x) => x !== id) : [...done, id];
    setDone(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* 이번에만 쓴다 */ }
  }
  const items = (list: Item[]) => (
    <ol className="todo">
      {list.map((x) => (
        <li key={x.id}>
          <label><input type="checkbox" checked={done.includes(x.id)} onChange={() => toggle(x.id)} /><span>{x.t}</span></label>
          <p>{x.d}</p>
          {x.bring && <p>가져갈 것: {x.bring}</p>}
          <p className="under">{x.src.map((s) => <a key={s} className="src" href={SOURCES[s].url} target="_blank" rel="noopener noreferrer">{SOURCES[s].name}</a>)}</p>
        </li>
      ))}
    </ol>
  );
  return (
    <>
      <section className="block">
        <h2>도착 후 할 일</h2>
        <p>위에서부터 차례로 하면 돼요. 체크한 것은 이 기기에 저장돼요.</p>
        {items(ARRIVE)}
        <MapView what="役所" title={`${place.ko ?? place.ja} 구청·시청`} place={place} zoom={placeZoom(place)} note=". 사는 곳을 맡은 구청이나 시청에서만 신고할 수 있어요." />
      </section>
      <section className="block">
        <h2>일본을 떠나기 전 할 일</h2>
        {items(LEAVE)}
      </section>
    </>
  );
}
