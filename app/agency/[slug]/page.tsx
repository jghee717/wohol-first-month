import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AgencyResult from "@/components/AgencyResult";
import AgentFinder from "@/components/AgentFinder";
import { GenRankSource } from "@/components/GenRankSource";
import { PICKS, PICKS_CHECKED } from "@/data/picks";
import { LISTS } from "@/lib/agents";
import { named, withPage } from "@/lib/agency";
import { answersOf, genrankUrl, weekText } from "@/lib/ask";
import { getAsk } from "@/lib/genrank";

export const revalidate = 3600;
type P = { params: Promise<{ slug: string }> };
const load = async () => { const { data } = await getAsk(); return { data, list: data ? withPage(named(data)) : [] }; };
export const generateStaticParams = async () => (await load()).list.map((x) => ({ slug: x.slug }));
const find = async (params: P["params"]) => { const slug = decodeURIComponent((await params).slug), { data, list } = await load(); return { data, list, x: list.find((v) => v.slug === slug) }; };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { x } = await find(params);
  if (!x) return {};
  const title = `${x.name}, 일본 워홀 비자 접수 명단에 ${x.agent ? "있어요" : "없어요"}`;
  const description = `${x.said.map((s) => s.ai).join(", ")}가 추천한 ${x.name}을 일본 공관의 비자 대행기관 명단과 맞춰 봤어요. 상담 때 물어볼 말과 접수하는 지정 기관 전화번호도 있어요.`;
  const url = `/agency/${encodeURIComponent(x.slug)}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url } };
}

export default async function Page({ params }: P) {
  const { data, list, x } = await find(params);
  if (!x || !data) notFound();
  const japan = PICKS.find((p) => p.match.test(x.name));
  return (
    <main>
      <div className="intro"><h1>{x.name}, 일본 워홀 비자를 접수할 수 있을까요?</h1><p>AI가 추천한 이름을 일본 공관이 지정한 비자 대행기관 명단과 맞춰 봤어요.</p></div>
      <section className="block one">
        <dl className="pair">
          <div><dt>AI가 추천한 이름</dt><dd>{x.name}</dd></div>
          <div><dt>지정 명단</dt><dd>{x.agent ? <span className="slot yes">있음</span> : <span className="slot">없음</span>}</dd></div>
        </dl>
        <AgencyResult x={x} path={`/agency/${encodeURIComponent(x.slug)}`}><h2 className="sub">여기에 맡길 수 있어요</h2><AgentFinder /></AgencyResult>
      </section>
      {japan && <section className="block"><h2>일본 워홀을 도와주나요?</h2><p>공식 사이트에서 본 내용이에요: {japan.note}</p><p className="under"><a className="src" href={japan.url} target="_blank" rel="noopener noreferrer">공식 사이트</a> {PICKS_CHECKED} 확인</p></section>}
      <section className="block">
        <h2>왜 명단을 봐야 하나요?</h2>
        <p>서울과 부산 관할에 살면 대사관 창구나 우편으로는 워홀 비자를 낼 수 없고, 일본 공관이 지정한 곳에 맡겨야 해요. 명단에 없는 유학원도 지정 기관에 접수를 맡겨 도와줄 수 있어요. 그때는 수수료가 따로 드는지 확인하세요.</p>
        <p>이름만 맞춰 본 결과예요. 회사 이름이 다르게 적혀 있으면 놓칠 수 있어요. AI에게 한 질문에는 일본이 없었어요.</p>
        <p className="under">명단 {LISTS.seoul.date} 서울, {LISTS.busan.date} 부산. AI 답 {weekText(answersOf(data, "agency"))}. <GenRankSource href={genrankUrl("agency")} /></p>
        <p className="jump"><Link href="/#agency">다른 유학원 찾아보기</Link><Link href="/ask/agency">AI별 답 보기</Link></p>
      </section>
      <nav className="block pages" aria-label="다른 유학원"><h2>AI가 추천한 다른 유학원</h2>{list.filter((v) => v !== x).map((v) => <p key={v.slug}><Link href={`/agency/${encodeURIComponent(v.slug)}`}>{v.name}</Link></p>)}</nav>
    </main>
  );
}
