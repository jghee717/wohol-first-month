"use client";

import { useId, useState } from "react";
import { PICKS_CHECKED } from "@/data/picks";
import { answersOf, brandUrl, question, weekText, type AskData, type QuestionId } from "@/lib/ask";
import { forJapan, recommended, topWithoutJapan } from "@/lib/picks";
import { Brand, GenRankSource } from "./GenRankSource";

/** 탭 맨 위 버튼. 누르면 AI가 추천한 곳 가운데 일본에서 쓸 수 있는 곳을 펼친다 */
export default function AiPicks({ data, message, id, title, next, sites }: { data: AskData | null; message: string | null; id: QuestionId; title: string; next: string; sites?: { name: string; href: string }[] }) {
  const [open, setOpen] = useState(false);
  const box = useId();
  const all = data ? recommended(data, id) : [];
  const list = forJapan(all);
  const top = data && list.length ? topWithoutJapan(data, id) : null;
  return (
    <section className="picks">
      <button type="button" aria-expanded={open} aria-controls={box} onClick={() => setOpen(!open)}><span>{title}{list.length > 0 && <small>{list[0].name}{list.length > 1 && ` 외 ${list.length - 1}곳`}</small>}</span><b aria-hidden="true">{open ? "−" : "+"}</b></button>
      <div id={box} className="open" hidden={!open}>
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
