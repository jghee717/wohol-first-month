"use client";

import { AGENTS } from "@/lib/agents";
import { PAPERS } from "@/lib/papers";
import type { View } from "./Dock";

export const TABS = [{ id: "home", ko: "집 구하기" }, { id: "study", ko: "교육" }, { id: "work", ko: "일자리" }, { id: "agency", ko: "유학원" }, { id: "todo", ko: "할 일" }] as const;
export type TabId = (typeof TABS)[number]["id"];

/** 넓은 화면의 첫 메뉴. 영수증 옆에 이름과 들어 있는 것만 적고, 누르면 목록이 열린다. 휴대폰에서는 Dock이 맡는다 */
export default function Menu({ home, study, wage, onView }: { home: string; study: string; /** 최저시급(엔) */ wage: number; onView: (v: View) => void }) {
  const about: Record<TabId, string> = {
    home, study,
    work: `외국인 알바 공고, 최저시급 ${wage.toLocaleString("ko-KR")}엔`,
    agency: `비자를 맡길 수 있는 지정 기관 ${AGENTS.length}곳`,
    todo: `비자 서류 ${PAPERS.length}가지와 도착 후 할 일`,
  };
  return (
    <nav className="menu" aria-label="메뉴">
      {TABS.map((t) => <a key={t.id} href={`#${t.id}`} onClick={(e) => { e.preventDefault(); onView(t.id); }}><b>{t.ko}</b><span>{about[t.id]}</span></a>)}
    </nav>
  );
}
