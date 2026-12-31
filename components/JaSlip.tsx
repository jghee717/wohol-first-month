"use client";

import { Fragment, useState } from "react";
import { readAloud } from "@/lib/mic";
import { answersIn, ENOUGH, gbKo, namesIn, PAIRS, pairOf, plansIn, type Offer, type PairData } from "@/lib/pair";
import type { Result } from "@/lib/calc";
import { costSum } from "@/lib/calc";
import { signs, won } from "@/lib/format";
import CopyButton from "./CopyButton";
import { PairSource } from "./GenRankSource";

const HOUSE = pairOf("house")!;
/** 줄이 바뀌어도 낱말이 끊기지 않는 자리 */
const CUT = HOUSE.ja.replace(/おすすめの|シェアハウス/g, "$&|").split("|");
/** 소리 내어 읽을 문장. 읽은 만큼 붉은색이 찬다 */
export const Phrase = () => (
  <div className="phrase">
    <p className="say-ja" lang="ja"><span>{CUT.map((x) => <Fragment key={x}>{x}<wbr /></Fragment>)}</span></p>
    <p className="say-ko">{HOUSE.say}</p>
  </div>
);

/** 찢어진 자리에서 일본어로 다시 묻자고 권한다 */
export function AskJa({ ko, ja, both, onSpeak, onSkip }: { ko: number; ja: number; both: string[]; onSpeak: () => void; onSkip: () => void }) {
  const [mute, setMute] = useState(false);
  return (
    <div className="ask-ja">
      <p className="say-why">AI에게 같은 질문 {PAIRS.length}개를 한국어로 하면 {ko}곳, 일본어로 하면 {ja}곳을 추천해요. {both.length ? <>둘 다 나온 곳은 <b>{both.length}곳</b>뿐이에요.</> : <b>겹치는 곳이 없어요.</b>}</p>
      <Phrase />
      <button type="button" className="main say-go" onClick={onSpeak}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21" /></svg>일본어로 말하기</button>
      <div className="say-alt">
        <button type="button" onClick={() => setMute(!readAloud(HOUSE.ja))}>발음 듣기</button>
        <button type="button" onClick={onSkip}>말하지 않고 보기</button>
      </div>
      <p className="say-how" role="status">{mute ? "이 기기에는 일본어 목소리가 없어요. 위의 한글 발음을 보고 읽어 보세요." : "마이크는 소리 크기만 재요. 녹음하거나 보내지 않아요."}</p>
    </div>
  );
}

/** 일본어 답으로 이어서 인쇄되는 영수증. 회사와 요금은 GenRank 답에서, 월세는 그 회사들의 집 목록에서 온다 */
export default function JaSlip({ data, offer, r, place, krw, koKrw, onHomes }: { data: PairData; /** 이 현에 있는 추천 회사의 집 */ offer: Offer | null; r: Result; place: string; krw: number; koKrw: number; onHomes: () => void }) {
  const house = answersIn(data, "house", "ja"), jobs = answersIn(data, "job", "ja"), plans = plansIn(data);
  const top = (q: "house" | "job", total: number, n: number) => namesIn(data, q, "ja").filter((x) => x.count > total / 2).slice(0, n);
  const homes = top("house", house.length, 4), apps = top("job", jobs.length, 5), full = apps.filter((x) => x.count === jobs.length);
  const man = (n: number) => (n < 5_000 ? "0원" : `${Math.round(n / 10_000)}만 원`);
  const used = !!r.offer && !!offer;
  return (
    <>
      {homes.length > 0 && <section>
        <h4><span lang="ja">{HOUSE.ja}</span>{HOUSE.mean}</h4>
        <ul>{homes.map((x) => <li key={x.name}><span>{x.ko ?? x.name}{x.ko && x.ko !== x.name && <small lang="ja">{x.name}</small>}</span><b>AI {house.length}곳 중 {x.count}곳</b></li>)}</ul>
        {used ? <p className="got"><span>{place} 집 {offer.n}곳의 입주비와 첫 달 월세·관리비</span><b>{won(costSum(r, ["rent", "movein", "util"]))}</b></p>
          : <p className="under">{offer ? (offer.n < ENOUGH ? `${place}에는 이 회사들의 집이 ${offer.n}곳뿐이라 월세는 지역 평균으로 계산해요.` : "지금은 직접 고른 월세로 계산하고 있어요.") : `${place}에는 이 회사들의 집을 찾지 못해 월세는 지역 평균으로 계산해요.`}</p>}
      </section>}
      {plans.list.length > 0 && <section>
        <h4><span lang="ja">{pairOf("sim")!.ja}</span>{pairOf("sim")!.mean}</h4>
        <ul>{plans.list.map((x) => <li key={x.brand}><span>{x.ko} {gbKo(x.gb)}{x.ko !== x.brand && <small lang="ja">{x.brand}</small>}</span><b>{x.yen.toLocaleString("ko-KR")}엔</b></li>)}</ul>
        <p className="got"><span>첫 달 통신비</span><b>{signs(costSum(r, ["phone"]))}</b></p>
      </section>}
      {full.length > 0 && <section>
        <h4><span lang="ja">{pairOf("job")!.ja}</span>{pairOf("job")!.mean}</h4>
        <p>{full.map((x) => x.ko ?? x.name).join(", ")}<small> AI {jobs.length}곳이 모두 추천</small></p>
      </section>}
      <p className="sum"><span>일본어로 알게 된 돈<small>한국어로 물었을 때는 {man(koKrw)}</small></span><b>{man(krw)}</b></p>
      <div className="two">
        <CopyButton text={HOUSE.ja} label="질문 복사하기" />
        {used && <button type="button" className="more" onClick={onHomes}>집 {offer.n}곳 보기</button>}
      </div>
      <p className="under">회사와 요금은 AI 답에 나온 그대로이고, 월세와 입주비는 그 회사들이 공개한 금액이에요. 많이 말한 순서이고 품질 순위가 아니에요. {house[0]?.week} 주 측정, 일본어 답은 매달 재요. <PairSource q="house" /> <PairSource q="sim" /> <PairSource q="job" /></p>
    </>
  );
}
