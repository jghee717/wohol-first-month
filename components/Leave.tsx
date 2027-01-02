"use client";

import { addDays, dayKo, daysTo, planOf } from "@/lib/calendar";

/** 첫 화면의 출국일. 넣고 나면 다시 열 때마다 남은 날과 바로 다음 할 일이 맨 위에 나온다 */
export default function Leave({ leave, now, onLeave, onGo }: { leave: string; now: string; onLeave: (d: string) => void; onGo: () => void }) {
  if (!leave) return (
    <div className="dday">
      <label htmlFor="leave-first"><b>언제 떠나세요?</b> 출국일을 넣으면 다시 열 때마다 남은 날과 다음 할 일을 맨 위에 보여 드려요.</label>
      <input id="leave-first" type="date" min={addDays(now, -364)} onChange={(e) => onLeave(e.target.value)} />
    </div>
  );
  const left = daysTo(now, leave), next = planOf(leave).find((p) => p.day >= now);
  return (
    <div className="dday on">
      <p><b>{left > 0 ? `출국까지 ${left}일` : left === 0 ? "오늘 출국" : "일본 생활 중"}</b>{next && <> 다음은 {dayKo(next.day)} <strong>{next.t}</strong></>}</p>
      <button type="button" onClick={onGo}>할 일 보기</button>
    </div>
  );
}
