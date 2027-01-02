import Link from "next/link";
import type { Inputs } from "@/lib/calc";
import { getFx } from "@/lib/fx";
import { startPlace } from "@/lib/plans";
import { today9 } from "@/lib/calendar";
import { named, spanWeeks, withPage } from "@/lib/agency";
import AgencyCheck from "./AgencyCheck";
import Calculator from "./Calculator";
import Intake from "./Intake";
import { answersOf, QUESTIONS, weekText } from "@/lib/ask";
import { getAsk, getPairs } from "@/lib/genrank";
import { PAIRS } from "@/lib/pair";
import { CITIES } from "@/data/costs";

export default async function HomeView({ inputs, title, lead, full }: { inputs: Inputs; title: string; lead: string; /** 집, 교육, 일자리 목록까지 첫 HTML에 넣을지 */ full?: boolean }) {
  const [fx, ask, pairs] = await Promise.all([getFx(), getAsk(), getPairs()]);
  const list = ask.data ? named(ask.data) : [];
  return (
    <main>
      <div className="strip"><div id="dday" /><Intake start={today9()} /></div>
      <Calculator initial={inputs} full={full} intro={<div className="intro"><h1>{title}</h1><p>{lead}</p></div>} fx={fx} startPlace={startPlace(inputs.pref)} ask={ask.data} askMessage={ask.message ?? pairs.message} pairs={pairs.data}
        agency={ask.data && list.length > 0 && <AgencyCheck list={list} pages={withPage(list).map((x) => x.slug)} weeks={spanWeeks(ask.data)} when={weekText(answersOf(ask.data, "agency"))} />} />
      <nav className="block pages" aria-label="AI에게 물은 질문">
        <h2>워홀 준비하며 AI에게 물어볼 만한 질문</h2>
        <p className="under">누르면 AI마다 실제로 한 말과 빠뜨린 것을 볼 수 있어요. <a className="src" href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">출처: GenRank.com</a></p>
        <div className="cols">
          <div>{QUESTIONS.map((q) => <p key={q.id}><Link href={`/ask/${q.id}`}>{q.text}</Link></p>)}</div>
          <div>
            {pairs.data && <>
              <h3 className="sub">일본어로 물으면 답이 달라요</h3>
              {PAIRS.map((p) => <p key={p.id}><Link href={`/ask/${p.page}`}>일본 {p.short} 추천<small lang="ja">{p.ja}</small></Link></p>)}
            </>}
            <h3 className="sub">도시별 첫 달 비용</h3>
            <p>{CITIES.map((c) => <Link key={c.slug} href={`/${c.slug}`}>{c.ko}</Link>)}</p>
            <h3 className="sub">일본 방 크기</h3>
            <p><Link href="/room">다다미 장수별 월세와 내 방에 깔아 보기</Link></p>
          </div>
        </div>
      </nav>
    </main>
  );
}
