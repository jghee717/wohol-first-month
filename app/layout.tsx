import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_KR, Nanum_Gothic_Coding, Noto_Sans_JP } from "next/font/google";
import Link from "next/link";
import { siteUrl } from "@/lib/plans";
import "./globals.css";

const body = IBM_Plex_Sans_KR({ weight: ["400", "600"], subsets: ["latin"], variable: "--body", preload: false });
const num = Nanum_Gothic_Coding({ weight: ["400", "700"], subsets: ["latin"], variable: "--num", preload: false });
// 일본어 글꼴이 없는 기기에서 한자가 네모로 나오지 않게 한다. 쓰는 글자 묶음만 내려받는다
const jp = Noto_Sans_JP({ subsets: ["latin"], variable: "--jp", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "일본 워홀 초기비용 계산기 | 워홀 첫 달", template: "%s | 워홀 첫 달" },
  description: "일본 워킹홀리데이 가기 전, 도시와 집을 고르면 초기 자금과 한 달 생활비, 주 몇 시간 일해야 하는지 계산해요.",
  openGraph: { siteName: "워홀 첫 달", locale: "ko_KR", type: "website" },
};
export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${body.variable} ${num.variable} ${jp.variable}`}>
      <body>
        <header className="top"><Link href="/">워홀 첫 달</Link><nav><Link href="/sources">출처</Link></nav></header>
        {children}
        <footer className="foot">
          <p>모든 금액은 공개 자료로 어림잡은 추정이에요. 비자와 세금은 신청 전에 공식 안내를 다시 확인하세요.</p>
          <p><Link href="/sources">자료 출처와 확인 날짜</Link></p>
        </footer>
      </body>
    </html>
  );
}
