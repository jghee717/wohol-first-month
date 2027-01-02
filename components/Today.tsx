"use client";

import { addDays, dayKo } from "@/lib/calendar";
import type { Result } from "@/lib/calc";
import { tearDay } from "@/lib/days";
import { dayNo, planned, tearFrom, type Left } from "@/lib/today";

const MAN = 10_000, man = (n: number) => `${Math.round(n / MAN).toLocaleString("ko-KR")}만 원`;
/** 출국일이 지난 뒤 다시 열면 보인다. 계획대로면 오늘 얼마가 남아야 하는지, 실제로 남은 돈은 며칠째에 떨어지는지 */
export default function Today({ r, wallet, leave, now, left, onLeft }: { r: Result; /** 들고 간 돈. 정하지 않았으면 null */ wallet: number | null; leave: string; now: string; left: Left | null; onLeft: (l: Left | null) => void }) {
  const n = dayNo(leave, now);
  if (!n || r.noRent) return null;
  const from = left && dayNo(leave, left.on), day = left && from ? tearFrom(r, from, left.krw) : null;
  const plan = wallet === null ? null : tearDay(r, wallet), more = left && from && plan !== null && day !== null ? day - plan : 0;
  return (
    <section className="today" aria-labelledby="today-title">
      <h3 id="today-title">도착 {n}일째</h3>
      {wallet !== null && <p>{man(wallet)}을 들고 갔다면 오늘 <b>{man(planned(r, wallet, n))}</b>이 남아 있어야 해요.</p>}
      <label htmlFor="left">지금 남은 돈<span><input id="left" type="text" inputMode="numeric" autoComplete="off" maxLength={4} value={left ? String(Math.round(left.krw / MAN)) : ""} placeholder="예: 90" onChange={(e) => { const v = e.target.value.replace(/\D/g, ""); onLeft(v ? { on: now, krw: Number(v) * MAN } : null); }} /> 만 원</span></label>
      {left && from && <p role="status"><b>{day === null ? "1년이 지나도 남아요" : `이대로면 ${day}일째(${dayKo(addDays(leave, day - 1))})에 비어요`}</b>{more !== 0 && ` 계획보다 ${Math.abs(more)}일 ${more < 0 ? "빨라요" : "늦어요"}.`}{left.on !== now && ` ${dayKo(left.on)}에 적은 돈으로 셌어요.`}</p>}
      <p className="under">나가는 돈은 영수증의 추정 금액으로 셌고, 버는 돈은 넣지 않았어요. 적은 금액은 이 기기에만 저장돼요.</p>
    </section>
  );
}
