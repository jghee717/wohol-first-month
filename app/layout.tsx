import type { Metadata, Viewport } from "next";
import { Do_Hyeon, IBM_Plex_Sans_KR, Noto_Sans_JP } from "next/font/google";
import Link from "next/link";
import { siteUrl } from "@/lib/plans";
import "./globals.css";
import "./phone.css";
import "./wide.css";

const body = IBM_Plex_Sans_KR({ weight: ["400", "600"], subsets: ["latin"], variable: "--body", preload: false });
// 제목과 합계에만 쓰는 간판 글씨
const title = Do_Hyeon({ weight: "400", subsets: ["latin"], variable: "--title", preload: false });
// 일본어 글꼴이 없는 기기에서 한자가 네모로 나오지 않게 한다. 쓰는 글자 묶음만 내려받는다
const jp = Noto_Sans_JP({ subsets: ["latin"], variable: "--jp", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "일본 워홀 초기비용 계산기 | 워홀 첫 달", template: "%s | 워홀 첫 달" },
  description: "들고 갈 돈을 정하면 일본 워홀 첫 달 영수증이 며칠째에 찢어지는지 보여 드려요. 휴대폰으로 바닥을 비추면 일본 쉐어하우스의 방이 내 방 바닥에 깔려요.",
  openGraph: { siteName: "워홀 첫 달", locale: "ko_KR", type: "website" },
};
export const viewport: Viewport = { themeColor: "#f8e6e3" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${body.variable} ${title.variable} ${jp.variable}`}>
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
