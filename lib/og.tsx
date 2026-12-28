import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { calculate, DEFAULTS, type Inputs } from "./calc";
import { span, won } from "./format";
import { getFx } from "./fx";

export const ogSize = { width: 1200, height: 630 };

export async function ogImage(heading: string, inputs: Inputs = DEFAULTS) {
  const [font, fx] = await Promise.all([readFile(join(process.cwd(), "assets/NanumGothicCoding-Bold.ttf")), getFx()]);
  const r = calculate(inputs, fx.rate);
  const row = (k: string, v: string) => (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 46, padding: "24px 0", borderTop: "3px dashed #111" }}><span>{k}</span><span>{v}</span></div>
  );
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", justifyContent: "center", background: "#e9e7e1", fontFamily: "N", color: "#111" }}>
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
      <div style={{ width: "100%", height: "100%", display: "flex", justifyContent: "center", background: "#e9e7e1", fontFamily: "N", color: "#111" }}>
        <div style={{ width: 960, height: 630, background: "#fff", padding: "56px 64px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div style={{ fontSize: 34 }}>워홀 첫 달</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 30, paddingBottom: 28, marginBottom: 32, borderBottom: "3px dashed #111", wordBreak: "keep-all" }}>{`“${asked}”`}</span>
            <span style={{ fontSize: 64, lineHeight: 1.3, color: "#b8261c", wordBreak: "keep-all" }}>{found}</span>
          </div>
          <div style={{ fontSize: 28 }}>출처: GenRank.com</div>
        </div>
      </div>
    ),
    { ...ogSize, fonts: [{ name: "N", data: font, weight: 700, style: "normal" }] },
  );
}
