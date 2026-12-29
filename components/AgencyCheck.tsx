"use client";

import { useState } from "react";
import { findAgent, LISTS, nameHas, searchAgents } from "@/lib/agents";
import { compare, type Named } from "@/lib/agency";
import { genrankUrl } from "@/lib/ask";
import AgencyResult from "./AgencyResult";
import AgentFinder from "./AgentFinder";
import { GenRankSource } from "./GenRankSource";

const TOP = 6;
/** 유학원 메뉴. 먼저 맡길 수 있는 지정 기관을 보여 주고, 그 아래에서 AI가 추천한 이름을 대조한다. 왼쪽은 AI가 추천한 이름, 오른쪽은 일본 공관 명단에 같은 이름이 있는지다 */
export default function AgencyCheck({ list, pages, weeks, when }: { list: Named[]; pages: string[]; weeks: number; when: string }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState("");
  const word = q.trim(), c = compare(list);
  const fromList = searchAgents(word).filter((a) => !list.some((x) => x.agent === a)).map((a): Named => ({ name: a.name, slug: "", said: [], count: 0, agent: a }));
  const hit = word ? [...list.filter((x) => nameHas(x.name, word)), ...fromList] : list;
  // 어디에도 없는 이름도 명단과 맞춰 본 결과를 보여 준다
  const rows = word && !hit.length ? [{ name: word, slug: "", said: [], count: 0, agent: findAgent(word) }] : hit.slice(0, TOP);
  return (
    <>
    <section className="block" id="agents" aria-labelledby="agents-title">
      <h2 id="agents-title">일본 워홀 비자, 여기에 맡길 수 있어요</h2>
      <p>서울이나 부산 쪽에 살면 일본 공관이 지정한 기관에만 낼 수 있어요. 유학원을 거치지 않고 바로 맡겨도 돼요.</p>
      <AgentFinder />
    </section>
    <section className="block check" aria-labelledby="agency-title">
      <h2 id="agency-title">AI가 추천한 유학원도 지정 기관일까요?</h2>
      <p id="verdict" className="verdict"><b>{c.hit}곳</b><span>AI가 추천한 유학원 {c.total}곳 가운데<br />일본 공관 비자 접수 명단에 있는 곳</span></p>
      <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setOpen(""); }} placeholder="상담받을 유학원 이름" aria-label="유학원 이름 찾기" enterKeyHint="search" autoComplete="off" />
      <div className="match">
        <p className="cols" aria-hidden="true"><span>{word ? "찾은 이름" : "AI가 추천한 이름"}</span><span>지정 명단</span></p>
        <ul>
          {rows.map((x) => {
            const on = open === x.name;
            return (
              <li key={x.name}>
                <button type="button" aria-expanded={on} onClick={() => setOpen(on ? "" : x.name)}>
                  <span className="who">{x.name}<small>{x.said.length ? `AI ${x.said.length}곳이 추천` : x.agent ? "지정 대행기관" : "AI 답에 없는 이름"}</small></span>
                  <span className={x.agent ? "slot yes" : "slot"}>{x.agent ? "있음" : "없음"}</span>
                </button>
                {on && <div className="res"><AgencyResult x={x} path={pages.includes(x.slug) ? `/agency/${x.slug}` : "/#agency"}><button type="button" className="more" onClick={() => document.getElementById("agents")?.scrollIntoView()}>맡길 수 있는 지정 기관 보기</button></AgencyResult></div>}
              </li>
            );
          })}
        </ul>
        {word && !hit.length && <p className="under">AI 답과 명단에 모두 없는 이름이에요. 상호를 짧게 넣어 다시 찾아보세요.</p>}
        {hit.length > TOP && <p className="under">{word ? "더 있어요. 이름을 길게 넣어 보세요." : "없음이어도 지정 기관에 대신 맡겨 주는 유학원일 수 있어요. 이름을 누르면 물어볼 말이 나와요."}</p>}
      </div>
      <details className="how">
        <summary>어떻게 맞춰 봤나요?</summary>
        <p>AI 6곳에 {weeks}주 동안 물은 “워킹홀리데이 준비 도와주는 유학원 어디가 좋아?”의 답에서 이름을 모았어요. 질문에 일본이 없어서 AI가 틀렸다는 뜻은 아니에요. 정부 창구, 어학원, 카페와 무엇인지 확인하지 못한 이름은 뺐어요.</p>
        <p>서울과 부산 관할은 일본 공관이 지정한 곳에서만 워홀 비자 서류를 받아요. 그 명단({LISTS.seoul.date} 서울, {LISTS.busan.date} 부산, 모두 {c.agents}곳)에 같은 이름이 있는지만 봤어요. 표기나 회사 이름이 다르면 놓칠 수 있어요.</p>
        <p className="under">{when}. <GenRankSource href={genrankUrl("agency")} /></p>
      </details>
    </section>
    </>
  );
}
