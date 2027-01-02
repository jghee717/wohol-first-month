import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { tearDay } from "./days";
import { calculate, DEFAULTS, type Inputs } from "./calc";
import { sketch } from "./floor";
import { span, won } from "./format";
import { getFx } from "./fx";
import { aiCosts } from "./genrank";

export const ogSize = { width: 1200, height: 630 };

export async function ogImage(heading: string, inputs: Inputs = DEFAULTS) {
  const [font, fx, ai] = await Promise.all([readFile(join(process.cwd(), "assets/NanumGothicCoding-Bold.ttf")), getFx(), aiCosts(inputs.pref)]);
  const r = calculate({ ...inputs, ...ai }, fx.rate);
  const row = (k: string, v: string) => (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 46, padding: "24px 0", borderTop: "3px dashed #111" }}><span>{k}</span><span>{v}</span></div>
  );
  const day = r.noRent ? null : tearDay(r, 1_500_000);
  // 150만 원이 떨어지는 날에 찢어진 영수증
  if (day) return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", justifyContent: "center", background: "#f8e6e3", fontFamily: "N", color: "#111" }}>
        <div style={{ width: 960, height: 630, background: "#fff", display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", flexDirection: "column", padding: "40px 64px 34px" }}>
            <span style={{ fontSize: 34 }}>워홀 첫 달</span>
            <span style={{ fontSize: 44, marginTop: 16 }}>{heading}</span>
            <span style={{ fontSize: 40, marginTop: 30, paddingTop: 26, borderTop: "3px dashed #111" }}>150만 원을 들고 가면</span>
          </div>
          <svg width="960" height="26" viewBox="0 0 960 26"><path d="M0 26V16L48 6L104 20L170 8L236 22L300 9L372 18L440 5L520 21L596 9L668 20L742 7L820 19L892 8L960 17V26z" fill="#f8e6e3" /></svg>
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: 168, background: "#f8e6e3", color: "#c8201a", fontSize: 88 }}>{`${day}일째, 지갑이 비어요`}</div>
          <svg width="960" height="34" viewBox="0 0 960 34"><path d="M0 0V10L56 22L118 8L190 24L262 11L330 26L404 12L480 28L552 14L628 29L700 16L776 30L850 18L910 32L960 22V0z" fill="#f8e6e3" /></svg>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "18px 64px", fontSize: 40 }}><span>초기 자금 (추정)</span><span>{won(r.initialKrw)}</span></div>
        </div>
      </div>
    ),
    { ...ogSize, fonts: [{ name: "N", data: font, weight: 700, style: "normal" }] },
  );
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", justifyContent: "center", background: "#f8e6e3", fontFamily: "N", color: "#111" }}>
        <div style={{ width: 960, height: 630, background: "#fff", padding: "44px 64px", display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 34 }}>워홀 첫 달</div>
          <div style={{ fontSize: 44, marginTop: 18 }}>{heading}</div>
          <div style={{ display: "flex", flexDirection: "column", margin: "34px 0 36px" }}>
            <span style={{ fontSize: 30 }}>초기 자금 (추정)</span>
            <span style={{ fontSize: 92, lineHeight: 1.25, color: "#c8281e" }}>{won(r.initialKrw)}</span>
          </div>
          {row("한 달 생활비", won(r.monthlyKrw))}
          {row("생활비를 벌려면 (세전)", `주 ${span(r.hours, "시간")}`)}
        </div>
      </div>
    ),
    { ...ogSize, fonts: [{ name: "N", data: font, weight: 700, style: "normal" }] },
  );
}

export async function ogAsk(asked: string, found: string) {
  const font = await readFile(join(process.cwd(), "assets/NanumGothicCoding-Bold.ttf"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", justifyContent: "center", background: "#f8e6e3", fontFamily: "N", color: "#111" }}>
        <div style={{ width: 960, height: 630, background: "#fff", padding: "56px 64px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div style={{ fontSize: 34 }}>워홀 첫 달</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 30, paddingBottom: 28, marginBottom: 32, borderBottom: "3px dashed #111", wordBreak: "keep-all" }}>{`“${asked}”`}</span>
            <span style={{ fontSize: 64, lineHeight: 1.3, color: "#c8201a", wordBreak: "keep-all" }}>{found}</span>
          </div>
          <div style={{ fontSize: 28 }}>출처: GenRank.com</div>
        </div>
      </div>
    ),
    { ...ogSize, fonts: [{ name: "N", data: font, weight: 700, style: "normal" }] },
  );
}

/** 방 크기 페이지의 공유 이미지. 화면과 같은 계산으로 방과 이불을 그린다 */
export async function ogRoom(head: string, tail: string, size: number) {
  const font = await readFile(join(process.cwd(), "assets/NanumGothicCoding-Bold.ttf")), s = sketch(size, 960, 350, 42), line = { stroke: "#111", strokeWidth: 4 };
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", background: "#f8e6e3", fontFamily: "N", color: "#111" }}>
        <div style={{ width: 960, background: "#fff", padding: "34px 64px 34px", display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 30 }}>워홀 첫 달</span>
          <span style={{ fontSize: 42, marginTop: 20 }}>{head}</span>
          <span style={{ fontSize: 72, marginTop: 22, color: "#c8201a" }}>{tail}</span>
        </div>
        <svg width="960" height="350" viewBox="0 0 960 350">
          {s.mats.map((p, i) => <polygon key={i} points={p} fill="#fffaf6" stroke="#c8201a" strokeWidth={3} />)}
          <polygon points={s.wall} fill="none" stroke="#c8201a" strokeWidth={9} />
          {s.bed && <polygon points={s.bed.body} fill="#fff" {...line} />}
          {s.bed && <polygon points={s.bed.pillow} fill="#f8e6e3" {...line} />}
        </svg>
      </div>
    ),
    { ...ogSize, fonts: [{ name: "N", data: font, weight: 700, style: "normal" }] },
  );
}
