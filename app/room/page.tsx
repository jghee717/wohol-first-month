import type { Metadata } from "next";
import Link from "next/link";
import RoomBlock from "@/components/RoomBlock";
import RoomTable from "@/components/RoomTable";
import { sizeSaid } from "@/lib/pair";
import { withRoom } from "@/lib/rooms";
import { sizes } from "@/lib/sizes";
import { TATAMI } from "@/lib/tatami";

export const revalidate = 3600;
export async function generateMetadata(): Promise<Metadata> {
  const { sets } = await sizes(), title = "일본 쉐어하우스·원룸 방 크기, 다다미 몇 장일까";
  const description = `도쿄, 가나가와, 오사카에서 넓이를 공개한 집 ${sets.reduce((n, s) => n + s.total, 0)}곳의 방을 다다미 장수와 평, 월세로 견줬어요. 휴대폰 카메라로 바닥을 비추면 내 방에 실제 크기로 깔아 볼 수 있어요.`;
  return { title, description, alternates: { canonical: "/room" }, openGraph: { title, description, url: "/room" } };
}

export default async function Page() {
  const { fx, pairs, sets } = await sizes(), { one, rooms, place } = sets[0];
  const tables = sets.map((s) => <RoomTable key={s.title} title={`${s.title}, 다다미 장수별 월세`} place={s.place} rooms={s.rooms} total={s.total} fx={fx} />);
  return (
    <main>
      <div className="room-top">
        <div className="intro">
          <h1>일본 방 크기, <span>내 방 바닥에 깔아 보기</span></h1>
          <p>휴대폰 카메라로 바닥을 비추면 도쿄 쉐어하우스의 방이 실제 크기로 깔려요. 아래 표에서 다른 크기도 고를 수 있어요.</p>
        </div>
        <div className="receipt room-page"><RoomBlock room={one} rooms={withRoom(rooms, one)} place={place} krw={null} fx={fx} said={pairs ? sizeSaid(pairs, one.by) : null} /></div>
        {tables[0]}
      </div>
      {tables.slice(1)}
      <section className="block">
        <h2>방 크기를 읽는 법</h2>
        <p>일본 부동산 광고는 다다미 한 장을 {TATAMI}㎡ 이상으로 계산해요. 이불 한 채(100×200cm)는 2㎡라서, 위의 {one.size}㎡ 방에 깔면 바닥이 {Math.round((1 - 2 / one.size) * 100)}%쯤 남아요.</p>
        <p className="jump"><Link href="/">도시와 집을 골라 첫 달 비용 계산하기</Link></p>
      </section>
    </main>
  );
}
