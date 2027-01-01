"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import { readAloud } from "@/lib/mic";
import { answersIn, ENOUGH, gbKo, namesIn, pairOf, plansIn, type Offer, type Overlap, type PairData } from "@/lib/pair";
import { dayKo } from "@/lib/calendar";
import { toldKrw } from "@/lib/days";
import type { Result } from "@/lib/calc";
import { costSum } from "@/lib/calc";
import { signs, won } from "@/lib/format";
import CopyButton from "./CopyButton";
import { PairSource } from "./GenRankSource";

const HOUSE = pairOf("house")!;
/** 줄이 바뀌어도 낱말이 끊기지 않는 자리 */
const CUT = HOUSE.ja.replace(/おすすめの|シェアハウス/g, "$&|").split("|");
/** 소리 내어 읽을 문장. 한국어와 일본어 가운데 아무거나 읽으면 되고, 종이가 나온 만큼 붉은색이 찬다 */
export const Phrase = () => (
  <div className="phrase">
    <p className="say-ja say-kr"><span>{HOUSE.mean}</span></p>
    <p className="say-or"><span>또는 일본어로</span></p>
    <p className="say-ja" lang="ja"><span>{CUT.map((x) => <Fragment key={x}>{x}<wbr /></Fragment>)}</span></p>
    <p className="say-ko">{HOUSE.say}</p>
  </div>
);

/** 찢어진 자리에서 일본어로 다시 묻자고 권한다 */
export function AskJa({ names: n, weeks, onSpeak, onSkip }: { names: Overlap; /** 두 언어를 잰 주 */ weeks: { ko: string; ja: string }; onSpeak: () => void; onSkip: () => void }) {
  const [mute, setMute] = useState(false);
  return (
    <div className="ask-ja">
      <p className="say-why">일본에서 살 집과 통신비는 일본어로 물은 답에 나와요. 한국어나 일본어로 읽으면 그 답으로 영수증이 이어져요.</p>
      <Phrase />
      <button type="button" className="main say-go" onClick={onSpeak}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21" /></svg>소리 내어 읽기</button>
      <div className="say-alt">
        <button type="button" onClick={() => setMute(!readAloud(HOUSE.ja))}>발음 듣기</button>
        <button type="button" onClick={onSkip}>말하지 않고 보기</button>
      </div>
      <p className="say-how" role="status">{mute ? "이 기기에는 일본어 목소리가 없어요. 위의 한글 발음을 보고 읽어 보세요." : "소리 크기만 재서 미리 받아 둔 답을 보여 드려요. 녹음하거나 보내지 않아요."}</p>
      <details className="how">
        <summary>왜 일본어로 물어보나요?</summary>
        <p>AI에게 쉐어하우스, 알뜰폰, 알바 앱을 한국어로 물으면 주로 한국 회사가, 일본어로 물으면 일본 회사가 나와요.{n.ais.length > 0 && <> 이름 {n.ko}개와 {n.ja}개 가운데 겹치는 것은 <b>{n.both.length}개</b>예요.</>}</p>
        {n.ais.length > 0 && <table className="fees">
          <thead><tr><th scope="col">질문</th><th scope="col">한국어</th><th scope="col">일본어</th><th scope="col">겹침</th></tr></thead>
          <tbody>{n.rows.map((x) => <tr key={x.id}><th scope="row"><Link href={`/ask/${pairOf(x.id)!.page}`}>{pairOf(x.id)!.short}</Link></th><td>{x.ko}개</td><td>{x.ja}개</td><td>{x.both.length}개</td></tr>)}</tbody>
        </table>}
        <p>두 언어에 모두 답한 AI {n.ais.length}곳({n.ais.join(", ")})의 답에 나온 이름만 셌어요. 한국어 질문에는 일본이라는 말이 없고, 잰 날도 한국어는 {dayKo(weeks.ko)} 주, 일본어는 {dayKo(weeks.ja)} 주로 달라요. <PairSource q="house" lang="ko" /> <PairSource q="house" /></p>
      </details>
    </div>
  );
}

/** 일본어 답으로 이어서 인쇄되는 영수증. 회사와 요금은 GenRank 답에서, 월세는 그 회사들의 집 목록에서 온다 */
export default function JaSlip({ data, offer, r, place, krw, onHomes }: { data: PairData; /** 이 현에 있는 추천 회사의 집 */ offer: Offer | null; r: Result; place: string; krw: number; onHomes: () => void }) {
  const house = answersIn(data, "house", "ja"), jobs = answersIn(data, "job", "ja"), plans = plansIn(data);
  const top = (q: "house" | "job", total: number, n: number) => namesIn(data, q, "ja").filter((x) => x.count > total / 2).slice(0, n);
  const homes = top("house", house.length, 4), apps = top("job", jobs.length, 5), full = apps.filter((x) => x.count === jobs.length);
  const man = (n: number) => (n < 5_000 ? "0원" : `${Math.round(n / 10_000)}만 원`);
  const used = !!r.offer && !!offer, phone = toldKrw(r, ["phone"]), home = krw - phone;
  return (
    <>
      {homes.length > 0 && <section>
        <h4><span lang="ja">{HOUSE.ja}</span>{HOUSE.mean}</h4>
        <ul>{homes.map((x) => <li key={x.name}><span>{(x.ko ?? x.name).replace(/ /g, "\u00a0")}{x.ko && x.ko !== x.name && <small lang="ja">{x.name}</small>}</span><b>AI {house.length}곳 중 {x.count}곳</b></li>)}</ul>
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
      <p className="sum"><span>일본어 답으로 채운 돈<small>AI 답에 적힌 통신비 {man(phone)}</small>{home >= 5_000 && <small>추천 회사가 공개한 집 비용 {man(home).replace(" ", "\u00a0")}</small>}</span><b>{man(krw)}</b></p>
      <div className="two">
        <CopyButton text={HOUSE.ja} label="질문 복사하기" />
        {used && <button type="button" className="more" onClick={onHomes}>집 {offer.n}곳 보기</button>}
      </div>
      <p className="under">회사와 요금은 AI 답에 나온 그대로이고, 월세·입주비·관리비는 그 회사들이 공개한 금액이에요. 많이 말한 순서이고 품질 순위가 아니에요. {house[0]?.week} 주 측정, 일본어 답은 매달 재요. <PairSource q="house" /> <PairSource q="sim" /> <PairSource q="job" /></p>
    </>
  );
}
