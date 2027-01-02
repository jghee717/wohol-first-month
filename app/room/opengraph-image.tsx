import { ogRoom } from "@/lib/og";
import { sizes } from "@/lib/sizes";
import { mats } from "@/lib/tatami";
export const alt = "도쿄 쉐어하우스 방에 이불 한 채를 깐 그림";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 3600;
export default async function Image() {
  const { one } = (await sizes()).sets[0];
  return ogRoom(`도쿄 쉐어하우스 월 ${one.rent.toLocaleString("ko-KR")}엔부터`, `다다미 ${mats(one.size)}장, ${one.size}㎡`, one.size);
}
