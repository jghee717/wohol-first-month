"use client";

import { useEffect, useState } from "react";
import { SOURCES } from "@/data/costs";
import { dayKo, daysTo, today } from "@/lib/calendar";
import { useDone } from "@/lib/done";
import { nextIntake, rangeKo } from "@/lib/intake";
import { PAPERS, papersDone } from "@/lib/papers";

/** 출국일을 넣지 않아도 보이는 가장 가까운 비자 접수일과 챙긴 서류 수. start는 서버가 그린 날짜라 화면이 뜬 뒤에 이 기기의 오늘로 맞춘다 */
export default function Intake({ start }: { start: string }) {
  const [now, setNow] = useState(start);
  const [done] = useDone();
  useEffect(() => { queueMicrotask(() => setNow(today())); }, []);
  const x = nextIntake(now);
  if (!x) return null;
  const n = daysTo(now, x.from), end = daysTo(now, x.to);
  return (
    <div className="intake">
      <p><b>{n > 0 ? `${x.q}분기 비자 접수까지 ${n}일` : end > 0 ? `${x.q}분기 비자 접수 중, ${end}일 남음` : `${x.q}분기 비자 접수 오늘 마감`}</b>
        <small>{rangeKo(x)}, 결과 {dayKo(x.result)} <a className="src" href={SOURCES.embassy.url} target="_blank" rel="noopener noreferrer" aria-label="일본대사관 발표">대사관 발표</a></small></p>
      <a className="papers-go" href="#todo">서류 <b>{papersDone(done)}/{PAPERS.length}</b></a>
    </div>
  );
}
