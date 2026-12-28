import { weekdays } from "@/lib/tatami";

/** 수업이 있는 요일만 칠한 일주일 칸 */
export default function Week({ when }: { when: string }) {
  const days = weekdays(when);
  if (!days.some((x) => x.on)) return null;
  return <span className="week7" role="img" aria-label={`수업 요일 ${days.filter((x) => x.on).map((x) => x.d).join(", ")}`}>{days.map((x) => <i key={x.d} className={x.on ? "on" : undefined}>{x.d}</i>)}</span>;
}
