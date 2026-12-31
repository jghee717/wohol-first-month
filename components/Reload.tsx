"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { dayKo } from "@/lib/calendar";
import { failKo, LIMIT, SLOW } from "@/lib/fail";

type State = { on: "idle" | "busy" | "slow" | "ok" | "fail"; text: string };

/** GenRank 새 답을 못 받았을 때 까닭과 지금 쓰는 답의 날짜를 알리고, 다시 불러온다 */
export default function Reload({ message, week, label = "다시 불러오기" }: { message: string | null; /** 지금 화면이 쓰는 답을 잰 주 */ week: string | null; label?: string }) {
  const router = useRouter();
  const [s, set] = useState<State>({ on: "idle", text: "" });
  const slow = useRef(0);
  useEffect(() => () => clearTimeout(slow.current), []);
  async function load() {
    set({ on: "busy", text: "GenRank에서 답을 불러오고 있어요." });
    slow.current = window.setTimeout(() => set({ on: "slow", text: "평소보다 오래 걸리고 있어요. 지금 보이는 금액은 그대로 써도 돼요." }), SLOW);
    try {
      const res = await fetch("/api/genrank", { signal: AbortSignal.timeout(LIMIT) });
      const d = await res.json() as { ok: boolean; message: string | null; ko: string | null };
      set(d.ok ? { on: "ok", text: `${d.ko ? `${dayKo(d.ko)} 주` : "가장 최근"} 답까지 받았어요.` } : { on: "fail", text: d.message ?? "새 답을 받지 못했어요." });
      if (d.ok) router.refresh();
    } catch (e) {
      set({ on: "fail", text: failKo(e, navigator.onLine) });
    } finally { clearTimeout(slow.current); }
  }
  const busy = s.on === "busy" || s.on === "slow";
  return (
    <div className={message ? "reload bad" : "reload"}>
      {message && <p>{message}{week && ` 그동안 ${dayKo(week)} 주에 받아 둔 답으로 계산해요.`}</p>}
      <button type="button" className="txt" onClick={load} disabled={busy}>{busy ? "불러오는 중" : label}</button>
      <p role={s.on === "fail" ? "alert" : "status"}>{s.text}</p>
    </div>
  );
}
