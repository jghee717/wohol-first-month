"use client";

import { useState } from "react";
import { SOURCES } from "@/data/costs";
import { agentsIn, LISTS, LISTS_CHECKED, type Area } from "@/lib/agents";

const AREAS = [{ id: "seoul", ko: "서울·경기 등" }, { id: "busan", ko: "부산·대구·울산·경상" }, { id: "jeju", ko: "제주" }] as const;
const FIRST = 5;

/** 비자 서류를 맡길 수 있는 지정 기관. 고르기 전에도 서울 관할이 보이고, 워홀 접수를 확인한 곳이 맨 앞이다 */
export default function AgentFinder() {
  const [area, setArea] = useState<Area | "jeju">("seoul");
  const [all, setAll] = useState(false);
  const list = agentsIn(area), sure = list.filter((a) => a.wh).length, src = area === "jeju" ? null : LISTS[area];
  return (
    <div className="finder">
      <fieldset className="choice">
        <legend>주민등록 주소가 어디인가요?</legend>
        <div className="opts">{AREAS.map((x) => <button key={x.id} type="button" aria-pressed={area === x.id} onClick={() => { setArea(x.id); setAll(false); }}>{x.ko}</button>)}</div>
      </fieldset>
      {area === "jeju" && <p>제주는 2026년까지 워홀 서류를 총영사관에 직접 냈어요. 다른 비자는 지정 기관으로 받고 있으니, 내기 전에 <a className="src" href="https://www.jeju.kr.emb-japan.go.jp/itpr_ko/relations_2.html" target="_blank" rel="noopener noreferrer">총영사관 안내</a>를 확인하세요.</p>}
      {src && <>
        <p>{list.length}곳 가운데 워홀 접수를 받는다고 직접 적어 둔 {sure}곳을 먼저 보여 드려요. 나머지는 전화로 물어보세요.</p>
        <ul className="agents">
          {(all ? list : list.slice(0, FIRST)).map((a) => (
            <li key={a.name}>
              <h4>{a.name}{a.wh && <span className="ok">워홀 접수 확인</span>}</h4>{a.wh && <p className="fee">{a.wh.fee}</p>}<p>{a.addr}</p>
              <div className="look"><a href={`tel:${a.tel}`}>{a.tel}</a><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${a.name.replace(/㈜|\(주\)|\(사\)/g, "")} ${a.addr}`)}`} target="_blank" rel="noopener noreferrer" aria-label={`${a.name} 지도`}>지도</a>{a.wh && <a href={a.wh.url} target="_blank" rel="noopener noreferrer" aria-label={`${a.name} 안내`}>안내</a>}</div>
            </li>
          ))}
        </ul>
        {!all && list.length > FIRST && <button type="button" className="more" onClick={() => setAll(true)}>{list.length}곳 모두 보기</button>}
        <p className="under">확인한 곳 다음은 명단에 적힌 순서이고, 잘하는 순서가 아니에요. <a className="src" href={src.url} target="_blank" rel="noopener noreferrer">{src.name} 명단</a> {src.date} 기준, {LISTS_CHECKED} 확인. 새해에 바뀔 수 있어요. 공관은 업체와 맺은 계약에 책임지지 않는다고 안내해요. <a className="src" href={SOURCES.whic.url} target="_blank" rel="noopener noreferrer">외교부 안내</a></p>
      </>}
    </div>
  );
}
