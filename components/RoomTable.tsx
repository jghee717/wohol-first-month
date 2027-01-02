"use client";

import { useState } from "react";
import type { Room } from "@/lib/floor";
import { mats, pyeong } from "@/lib/tatami";
import Floor from "./Floor";

/** 다다미 장수마다 월세가 가장 싼 집 하나씩. 줄을 누르면 그 방을 바닥에 깐다 */
export default function RoomTable({ title, place, rooms, total, fx }: { title: string; place: string; rooms: Room[]; /** 넓이가 적힌 집의 수 */ total: number; fx: number }) {
  const [id, setId] = useState<string | null>(null);
  return (
    <section className="block">
      <h2>{title}</h2>
      <table className="fees sizes">
        <thead><tr><th scope="col">다다미</th><th scope="col">넓이</th><th scope="col">가장 싼 집</th><th scope="col"><span className="sr">깔아 보기</span></th></tr></thead>
        <tbody>{rooms.map((r) => (
          <tr key={r.id}><th scope="row">{mats(r.size)}장</th><td>{r.size}㎡<small>{pyeong(r.size)}평</small></td><td><b>월 {r.rent.toLocaleString("ko-KR")}엔부터</b><small>{r.st}, {r.by}</small></td><td><button type="button" className="txt" onClick={() => setId(r.id)} aria-label={`${r.by} ${r.st} 방 깔아 보기`}>깔기</button></td></tr>
        ))}</tbody>
      </table>
      <p className="under">넓이를 공개한 집 {total}곳에서 집마다 가장 작은 방과 가장 싼 월세로 골랐어요.{rooms[0]?.one && " 원룸은 부엌과 욕실까지 합친 넓이예요."}</p>
      {id && <Floor rooms={rooms} start={id} place={place} krw={null} fx={fx} onClose={() => setId(null)} />}
    </section>
  );
}
