"use client";

import { useId, useState } from "react";
import { PICKS_CHECKED } from "@/data/picks";
import { answersOf, brandUrl, question, weekText, type AskData, type QuestionId } from "@/lib/ask";
import { forJapan, recommended, topWithoutJapan } from "@/lib/picks";
import Link from "next/link";
import { cardOf } from "@/lib/idcard";
import { answersIn, namesIn, pairOf, type PairData, type PairId } from "@/lib/pair";
import { Brand, GenRankSource, PairSource } from "./GenRankSource";

/** 탭 맨 위 버튼. 누르면 AI가 추천한 곳 가운데 일본에서 쓸 수 있는 곳을 펼친다 */
export default function AiPicks({ data, message, id, title, next, sites, pairs, pair }: { /** 짝지은 일본어 질문의 답이 있으면 그것부터 보여 준다 */ pairs?: PairData | null; pair?: PairId; data: AskData | null; message: string | null; id: QuestionId; title: string; next: string; sites?: { name: string; href: string }[] }) {
  const [open, setOpen] = useState(false);
  const box = useId();
  const all = data ? recommended(data, id) : [];
  const list = forJapan(all);
  const asked = pairs && pair ? answersIn(pairs, pair, "ja") : [], ja = pairs && pair ? namesIn(pairs, pair, "ja").filter((x) => x.count > asked.length / 2) : [], ask = pair && pairOf(pair)!;
  const best = ja.length ? ja.map((x) => x.ko ?? x.name) : list.map((p) => p.name);
  const top = data && list.length ? topWithoutJapan(data, id) : null;
  return (
    <section className="picks">
      <button type="button" aria-expanded={open} aria-controls={box} onClick={() => setOpen(!open)}><span>{title}{best.length > 0 && <small>{best[0]}{best.length > 1 && ` 외 ${best.length - 1}곳`}</small>}</span><b aria-hidden="true">{open ? "−" : "+"}</b></button>
      <div id={box} className="open" hidden={!open}>
        {ask && ja.length > 0 && <>
          <p>일본어로 “<span lang="ja">{ask.ja}</span>”라고 물은 답이에요.</p>
          <ol>{ja.map((x) => <li key={x.name}><b><Brand name={x.ko ?? x.name} href={x.url} /></b><p>AI {asked.length}곳 중 {x.count}곳이 추천. {x.official && <a className="src" href={x.official} target="_blank" rel="noopener noreferrer">공식 사이트</a>}</p>{pair === "job" && cardOf(x.name) && <p className="card-note"><strong>{cardOf(x.name)!.t}</strong> {cardOf(x.name)!.d} <a className="src" href={cardOf(x.name)!.url} target="_blank" rel="noopener noreferrer">본인 확인 안내</a></p>}</li>)}</ol>
          <p className="under">많이 말한 순서이고 품질 순위가 아니에요. {asked[0].week} 주 측정. <PairSource q={ask.id} /> <Link className="src" href={`/ask/${ask.page}`}>한국어 답과 비교</Link></p>
          <p>한국어로 물은 답은 이래요.</p>
        </>}
        {data && all.length ? (
          <>
            {top && <p className="gap">AI가 가장 많이 추천한 <b>{top.name}</b>에는 일본 안내가 없어요. 일본에서는 이곳을 보세요.</p>}
            {list.length ? (
              <ol>
                {list.map((p) => <li key={p.name}><b><Brand name={p.name} href={data.answers.flatMap((a) => (a.q === id ? a.names : [])).filter((n) => p.match.test(n)).map((n) => brandUrl(data, id, n)).find(Boolean) ?? null} /></b><p>{p.note} <a className="src" href={p.url} target="_blank" rel="noopener noreferrer">공식 사이트</a></p></li>)}
              </ol>
            ) : <p>AI가 많이 추천한 {all.slice(0, 5).map((p) => p.name).join(", ")}에는 일본 안내가 없어요.</p>}
            <p>{next}</p>
            {sites && <p className="sites">{sites.map((x) => <a key={x.name} href={x.href} target="_blank" rel="noopener noreferrer">{x.name}</a>)}</p>}
            <p className="under">AI에게 “{question(id)!.text}”{list.length ? "라고 물은 답에서 일본 워홀에 쓸 수 있는 곳만 골랐어요." : "라고 물은 답을 확인했어요."} 일본 이용 여부를 직접 확인해 둔 곳만 보여 드려서, AI가 추천한 전체 목록은 아니에요. 많이 언급한 순서이고 품질 순위가 아니에요. {weekText(answersOf(data, id))}, {PICKS_CHECKED}에 공식 사이트 확인. <GenRankSource q={id} /></p>
          </>
        ) : <p className="under">{message ?? "이 질문의 답이 아직 없어요."}</p>}
      </div>
    </section>
  );
}
