import { SOURCES } from "@/data/costs";
import { dayKo } from "@/lib/calendar";
import { CARD_CHECKED, cardsIn } from "@/lib/idcard";
import type { PairData } from "@/lib/pair";
import { PairSource } from "./GenRankSource";

/** AI가 일본어로 많이 추천한 곳마다, 새 재류카드로 가입되는지를 공식 안내와 함께 적는다 */
export default function CardTable({ data, q }: { data: PairData; q: "sim" | "job" }) {
  const c = cardsIn(data, q);
  if (!c.list.length) return null;
  return (
    <div className="cards">
      <ul>{c.list.map((x) => (
        <li key={x.name} data-way={x.rule.way}><b>{x.name}</b><strong>{x.rule.t}</strong><p>{x.rule.d} <a className="src" href={x.rule.url} target="_blank" rel="noopener noreferrer">공식 안내</a></p></li>
      ))}</ul>
      <p className="under">2026년 6월 14일부터 새 모양의 재류카드를 줘요. <a className="src" href={SOURCES.newcard.url} target="_blank" rel="noopener noreferrer">{SOURCES.newcard.name}</a> AI {c.answers}곳의 일본어 답에서 절반 넘게 추천한 곳을 {dayKo(CARD_CHECKED)}에 확인했어요{c.list.length < c.total && ` (${c.total - c.list.length}곳은 아직 확인하지 못했어요)`}. 규칙이 바뀔 수 있으니 가입하기 전에 다시 보세요. <PairSource q={q} /></p>
    </div>
  );
}
