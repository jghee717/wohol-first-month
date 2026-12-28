import prefs from "@/data/prefs.json";

/** 목록이 없는 현에서 자료가 있는 현으로 바로 옮긴다 */
export default function GoTo({ to, onGo }: { to: number[]; onGo: (pref: number) => void }) {
  return <span className="goto">{to.map((n) => <button key={n} type="button" onClick={() => onGo(n)}>{prefs[n - 1].ko} 보기</button>)}</span>;
}
