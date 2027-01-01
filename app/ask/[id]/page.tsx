import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Brand, GenRankSource } from "@/components/GenRankSource";
import CopyButton from "@/components/CopyButton";
import { brandUrl, answersOf, byModel, checkName, finding, question, QUESTIONS, tally, weeksOf, weekText } from "@/lib/ask";
import { getAsk, getPairs } from "@/lib/genrank";
import { overlap, pairFinding, PAIRS } from "@/lib/pair";
import PairPage from "@/components/PairPage";

export const revalidate = 3600;
export const dynamicParams = false;
/** 한국어 질문은 id, 한국어와 일본어를 견주는 질문은 page가 주소가 된다 */
export const generateStaticParams = () => [...QUESTIONS.map((q) => q.id), ...PAIRS.map((p) => p.page)].map((id) => ({ id }));
const pairAt = (id: string) => PAIRS.find((p) => p.page === id);
type P = { params: Promise<{ id: string }> };
const TAB = { home: "집 구하기", study: "교육", work: "일자리", agency: "유학원", todo: "할 일" } as const;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { id } = await params, pair = pairAt(id);
  if (pair) {
    const { data } = await getPairs();
    const title = (data && pairFinding(data, pair.id)) ?? `일본 ${pair.short} 추천`, all = data ? overlap(data) : null, n = all?.ais.length ? all.rows.find((x) => x.id === pair.id)! : null;
    const description = `GenRank가 “${pair.ko}”를 한국어와 일본어로 AI에게 물은 답을 나란히 견줬어요. ${n ? `두 언어에 모두 답한 AI ${all!.ais.length}곳에서 이름이 ${n.ko}개와 ${n.ja}개 나왔고 겹치는 것은 ${n.both.length}개예요. ` : ""}일본 워홀에서 쓸 ${pair.short} 정보와 일본어 질문 문장도 있어요.`;
    return { title, description, alternates: { canonical: `/ask/${id}` }, openGraph: { title, description, url: `/ask/${id}` } };
  }
  const q = question(id);
  if (!q) return {};
  const { data } = await getAsk();
  const f = data && finding(data, q.id);
  const title = f ?? `“${q.text}” AI 답과 일본 워홀`;
  const description = `AI에게 “${q.text}”라고 물은 답에 일본 워홀 준비에 필요한 ${q.look.map(checkName).join(", ")} 얘기가 있는지 AI별로 세었어요. 다시 물을 때 쓸 질문도 있어요.`;
  return { title, description, alternates: { canonical: `/ask/${q.id}` }, openGraph: { title, description, url: `/ask/${q.id}` } };
}

export default async function Page({ params }: P) {
  const { id } = await params, pair = pairAt(id);
  if (pair) { const { data, message } = await getPairs(); return <PairPage data={data} message={message} id={pair.id} />; }
  const q = question(id);
  if (!q) notFound();
  const { data, message } = await getAsk();
  const list = data ? answersOf(data, q.id) : [];
  const last = weeksOf(list).at(-1);
  const again = q.again.replace("{도시}", "도쿄");
  return (
    <main>
      <div className="intro">
        <h1>{(data && finding(data, q.id)) ?? `“${q.text}”`}</h1>
        <p>AI에게 “{q.text}”라고 물은 답을 읽고, 일본 워홀에 필요한 말이 있는지 세었어요.</p>
      </div>
      {data && last ? (
        <section className="block">
          <h2>AI별로 무엇을 말했나</h2>
          <table className="ask-count">
            <thead><tr><th scope="col">답에 나온 말</th><th scope="col">답 수</th><th scope="col">금액도 적은 답</th></tr></thead>
            <tbody>{q.look.map((id) => { const t = tally(data, q.id, id); return <tr key={id}><th scope="row">{checkName(id)}</th><td>{t.total}개 중 {t.hit}개</td><td>{list.filter((a) => a.priced?.includes(id)).length}개</td></tr>; })}</tbody>
          </table>
          <p className="under">{weekText(list)}. <GenRankSource q={q.id} /></p>
          <h3 className="sub">AI마다 비교하면</h3>
          <table className="byai">
            <thead><tr><th scope="col">AI</th><th scope="col">말한 것</th><th scope="col">한 번도 말하지 않은 것</th></tr></thead>
            <tbody>{byModel(data, q.id).map((m) => <tr key={m.model}><th scope="row">{m.name}</th><td>{m.said.map(checkName).join(", ") || "없음"}</td><td>{m.never.map(checkName).join(", ") || "없음"}</td></tr>)}</tbody>
          </table>
          <p className="under">{weekText(list)}. <GenRankSource q={q.id} /></p>
          <h3 className="sub">{last} 주에 실제로 한 말</h3>
          <ul className="models">
            {list.filter((a) => a.week === last).map((a) => {
              const said = q.look.filter((id) => a.hits[id]);
              return (
                <li key={a.model}>
                  <h4>{a.name}</h4>
                  {a.names.length > 0 && <p>말한 이름: {a.names.map((n, i) => <span key={n}>{i > 0 && ", "}<Brand name={n} href={brandUrl(data, q.id, n)} /></span>)}</p>}
                  {said.length ? said.map((id) => <p key={id} className="quote">{checkName(id)}: “…{a.hits[id]}…”</p>) : <p className="quote">위 항목을 말하지 않았어요.</p>}
                  {a.hits.money && <p className="quote">비용 얘기: “…{a.hits.money}…”</p>}
                </li>
              );
            })}
          </ul>
          <p className="under">{weekText(list)}. 답에 나온 낱말을 이 서비스가 직접 셌어요. 이름은 AI가 말한 순서이고 품질 순위가 아니에요. 질문에 일본이 들어 있지 않으면 AI는 한국 기준으로 답하기 쉬워요. <GenRankSource q={q.id} /></p>
          <details className="how"><summary>이렇게 센 것이라 놓칠 수 있어요</summary><ul>
            <li>정해 둔 낱말을 찾는 방식이라, 다른 말로 쓴 답은 놓칠 수 있어요.</li>
            <li>이름은 표기가 다르면 다른 곳으로 셀 수 있어요.</li>
            <li>AI {new Set(list.map((a) => a.model)).size}곳의 답 {list.length}개만 본 결과예요.</li>
          </ul></details>
        </section>
      ) : <p className="empty paper">{message ?? "이 질문의 답이 아직 없어요."} <GenRankSource q={q.id} /></p>}
      <section className="block ask">
        <h2>일본 워홀이라면 이렇게 물어보세요</h2>
        <blockquote>{again}</blockquote>
        <CopyButton text={again} label="이 질문 복사해서 AI에게 묻기" />
        <p className="jump"><Link href={`/#${q.tab}`}>{TAB[q.tab]} 탭에서 확인된 정보 보기</Link></p>
      </section>
      <nav className="block pages" aria-label="다른 질문"><h2>다른 질문</h2>{QUESTIONS.filter((x) => x.id !== q.id).map((x) => <p key={x.id}><Link href={`/ask/${x.id}`}>{x.text}</Link></p>)}{PAIRS.map((x) => <p key={x.id}><Link href={`/ask/${x.page}`}>일본 {x.short} 추천<small lang="ja">{x.ja}</small></Link></p>)}</nav>
    </main>
  );
}
