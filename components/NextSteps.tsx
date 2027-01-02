"use client";

import { addDays, dayKo } from "@/lib/calendar";
import { inquiryOf } from "@/lib/inquiry";
import { PAPERS } from "@/lib/papers";
import type { Home } from "@/lib/types";
import CopyButton from "./CopyButton";

type To = [tab: "home" | "study" | "work" | "agency" | "todo", id: string];
export type Go = (...to: To) => void;
/** short는 아직 안 했을 때의 버튼, link는 하고 난 뒤 이어서 할 일 */
type Step = { id: string; done: boolean; t: string; d: string; short: string; to: To; link?: { href: string; t: string }; /** 그 자리에서 복사할 일본어 글 */ copy?: { text: string; t: string; d: string } };

/** 영수증을 본 다음 할 일. 하나를 마치면 그다음 행동이 이어진다. 아래에는 다음에 다시 열었을 때 달라지는 것을 적는다 */
export function stepsOf({ papers, homes, places, days, where, leave = "" }: { leave?: string; /** 챙긴 비자 서류 수 */ papers: number; homes: Pick<Home, "name" | "ko" | "url" | "by">[]; places: { name: string; url: string }[]; days: number | null; where: string }): Step[] {
  const h = homes[0], c = places[0];
  const ready = papers >= PAPERS.length, there = days !== null && days < 0;
  const all: Step[] = [
    { id: "papers", done: ready, t: ready ? "비자 서류 맡기기" : "비자 서류 챙기기", d: ready ? `${PAPERS.length}가지를 다 챙겼어요` : `${PAPERS.length}가지 중 ${papers}가지 챙겼어요`, short: ready ? "맡길 곳 보기" : "서류 보기", to: ready ? ["agency", "agents"] : ["todo", "papers"] },
    { id: "home", done: !!h, t: h ? "고른 집에 빈방 물어보기" : "마음에 드는 집 고르기", d: h ? `${h.ko ?? h.name}${homes.length > 1 ? ` 외 ${homes.length - 1}곳` : ""}` : "체크하면 그 집 월세로 다시 계산해요", short: "집 고르기", to: ["home", "homes"],
      link: h && { href: h.url, t: "집 페이지" }, copy: h && { text: inquiryOf(h, leave, there), t: "일본어 문의글 복사", d: `문의글은 빈방, 들어갈 때 내는 돈, ${there ? "집을 미리 볼 수 있는지" : "한국에서 신청되는지"}를 물어요.` } },
    { id: "class", done: !!c, t: c ? "고른 곳의 신청 방법 보기" : "일본어 배울 곳 고르기", d: c ? c.name : `${where}에서 가까운 순`, short: "교실 고르기", to: ["study", "classes"],
      link: c && { href: c.url, t: "신청 방법" } },
    { id: "date", done: days !== null, t: days === null ? "출국일 넣기" : days > 0 ? `출국까지 ${days}일` : "오늘 출국", d: days === null ? "비자 접수부터 전입신고까지 날짜를 잡아요" : "날짜에 맞춘 할 일이 준비됐어요", short: days === null ? "출국일 넣기" : "할 일 보기", to: ["todo", "plan"] },
  ];
  // 도착한 뒤에는 비자 서류와 출국일 대신 전입신고가 먼저다
  return there ? [{ id: "arrive", done: false, t: "도착 후 할 일 하기", d: `전입신고는 ${dayKo(addDays(leave, 14))}까지예요`, short: "할 일 보기", to: ["todo", "arrive"] }, ...all.filter((s) => s.id === "home" || s.id === "class")] : all;
}

export default function NextSteps({ steps, wage, fx, week, onGo }: { steps: Step[]; wage: number; /** 1엔이 몇 원인지 */ fx: number; /** 유학원 답을 잰 가장 최근 주 */ week: string; onGo: Go }) {
  const next = steps.find((s) => !s.done), there = steps[0]?.id === "arrive";
  return (
    <section className="next" aria-labelledby="next-title" id="next">
      <h3 id="next-title">다음에 할 일</h3>
      <ol>
        {steps.map((s) => (
          <li key={s.id} className={s.done ? "done" : s === next ? "up" : undefined}>
            <div><b>{s.t}</b><small>{s.d}</small>{s.copy && <small>{s.copy.d}</small>}</div>
            {s.copy && <CopyButton className="copy" text={s.copy.text} label={s.copy.t} />}
            {s.link ? <a href={s.link.href} target="_blank" rel="noopener noreferrer">{s.link.t}</a> : <button type="button" onClick={() => onGo(...s.to)}>{s.short}</button>}
          </li>
        ))}
        <li><div><b>생활비를 벌 일자리 보기</b><small>최저임금 시급 {wage.toLocaleString("ko-KR")}엔부터</small></div><button type="button" onClick={() => onGo("work", "jobs")}>공고 보기</button></li>
      </ol>
      <h4>다음에 다시 열면</h4>
      <dl>
        <div><dt>찢어지는 날</dt><dd>오늘은 100엔이 {Math.round(fx * 100)}원이에요. 환율이 바뀌면 다시 계산해서 지난번보다 며칠 늘거나 줄었는지 알려 드려요.</dd></div>
        {week && <div><dt>AI 답</dt><dd>지금은 {dayKo(week)} 주의 답이에요. 매주 새 답이 나오면 0원이던 항목에 금액이 생겼는지 다시 세요.</dd></div>}
        <div><dt>도착한 뒤</dt><dd>{there ? "맨 위에 남은 돈을 적을 때마다 찢어지는 날을 다시 계산하고, 계획보다 며칠 빠른지 알려 드려요." : "출국일이 지나면 오늘 얼마가 남아 있어야 하는지 보여 드려요. 실제로 남은 돈을 적으면 찢어지는 날을 다시 계산해요."}</dd></div>
        <div><dt>하던 일</dt><dd>챙긴 서류, 고른 집과 교실, 출국일이 이 기기에 남아 있어서 이어서 할 수 있어요.</dd></div>
      </dl>
    </section>
  );
}
