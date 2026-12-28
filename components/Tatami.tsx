import { TATAMI, mats } from "@/lib/tatami";

const COLS = 4, W = 13, H = 6.5, MAX = 20;
/** 방 넓이를 다다미 장수로 그린다. 모든 방이 같은 축척이라 그림 크기로 견줄 수 있다 */
export default function Tatami({ size }: { size: number }) {
  const n = mats(size), draw = Math.min(n, MAX);
  return (
    <span className="tatami" title={`다다미 1장은 ${TATAMI}㎡로 계산`}>
      <svg viewBox={`0 0 ${COLS * W} ${(MAX / COLS) * H}`} aria-hidden="true">
        {Array.from({ length: draw }, (_, i) => <rect key={i} x={(i % COLS) * W + .5} y={(MAX / COLS - 1 - Math.floor(i / COLS)) * H + .5} width={W - 1} height={H - 1} />)}
      </svg>
      <small>다다미 {n}장</small>
    </span>
  );
}
