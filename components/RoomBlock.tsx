"use client";

import { useState } from "react";
import { dayKo } from "@/lib/calendar";
import type { Room } from "@/lib/floor";
import { won } from "@/lib/format";
import { mats, pyeong } from "@/lib/tatami";
import Floor from "./Floor";
import { PairSource } from "./GenRankSource";
import RoomDraw from "./RoomDraw";

/** AI가 추천한 회사의 집을 며칠 버티는지와 함께 방 크기로 보여 준다. 버튼을 누르면 내 방 바닥에 실제 크기로 깐다 */
export default function RoomBlock({ room, rooms, place, krw, fx, said, mine, onPick }: {
  room: Room; rooms: Room[]; place: string; krw: number | null; fx: number; /** 그 회사를 추천한 일본어 답과, 방 넓이를 말한 답의 수 */ said: { /** 답을 잰 주 */ week: string; all: number; named: number; size: number } | null; /** 체크해 둔 집 */ mine?: boolean; onPick?: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const n = mats(room.size);
  return (
    <section className="room-block" aria-labelledby="room-title" id="room">
      <h3 id="room-title">월 {room.rent.toLocaleString("ko-KR")}엔부터, 다다미 {n}장</h3>
      <button type="button" className="roompic" onClick={() => setOpen(true)} aria-label="이 방을 내 방 바닥에 깔아 보기"><RoomDraw size={room.size} label={`다다미 ${n}장, ${room.size}㎡ 방에 이불 한 채를 깐 그림`} /></button>
      <p>{mine ? "고른 집에서" : `${place} ${room.st} 근처 ${room.by}에서`} 가장 작은 방이에요. <span className="nw">{room.size}㎡</span>(<span className="nw">{pyeong(room.size)}평</span>)이고, 여기 살면 첫 달에 {won({ lo: room.need, hi: room.need })}이 들어요.</p>
      {said && said.named > 0 && <p className="under">{dayKo(said.week)} 주의 일본어 답 {said.all}개 가운데 {said.named}개가 {room.by}를 추천했지만, {said.size ? `방 넓이를 말한 답은 ${said.size}개뿐이었어요.` : "방이 얼마나 넓은지 말한 답은 없었어요."} <PairSource q="house" /></p>}
      <button type="button" className="main lay" onClick={() => setOpen(true)}>내 방 바닥에 실제 크기로 깔아 보기</button>
      {open && <Floor rooms={rooms} start={room.id} place={place} krw={krw} fx={fx} onPick={onPick} onClose={() => setOpen(false)} />}
    </section>
  );
}
