import "server-only";
import { FX_BASE } from "@/data/costs";
export type Fx = { rate: number; date: string; live: boolean };
const DAY = 86_400;

export async function getFx(): Promise<Fx> {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/JPY", { next: { revalidate: DAY }, signal: AbortSignal.timeout(6000) });
    const d = await res.json();
    const rate = d?.rates?.KRW;
    // 엔/원이 터무니없는 값이면 쓰지 않는다
    if (res.ok && typeof rate === "number" && rate > 4 && rate < 20)
      return { rate, date: new Date(d.time_last_update_unix * 1000).toISOString().slice(0, 10), live: true };
  } catch { /* 아래 기준 환율로 */ }
  return { rate: FX_BASE.krwPerJpy, date: FX_BASE.date, live: false };
}
