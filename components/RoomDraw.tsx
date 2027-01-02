import { sketch } from "@/lib/floor";

const W = 360, H = 200;
/** 비스듬히 내려다본 방과 이불 한 채 */
export default function RoomDraw({ size, label }: { size: number; label: string }) {
  const s = sketch(size, W, H);
  return (
    <svg className="roomdraw" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {s.mats.map((p, i) => <polygon key={i} points={p} />)}
      <polygon className="wall" points={s.wall} />
      {s.bed && <g className="bed"><polygon points={s.bed.body} /><polygon className="pillow" points={s.bed.pillow} /><polyline points={s.bed.fold} /></g>}
    </svg>
  );
}
