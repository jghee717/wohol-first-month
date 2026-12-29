import Link from "next/link";
import type { Inputs } from "@/lib/calc";
import { getFx } from "@/lib/fx";
import { startPlace } from "@/lib/plans";
import { today9 } from "@/lib/calendar";
import { named, spanWeeks, withPage } from "@/lib/agency";
import AgencyCheck from "./AgencyCheck";
import Calculator from "./Calculator";
import Intake from "./Intake";
import { answersOf, genrankUrl, QUESTIONS, weekText } from "@/lib/ask";
import { GenRankSource } from "./GenRankSource";
import { getAsk } from "@/lib/genrank";

export default async function HomeView({ inputs, title, lead, check = false }: { inputs: Inputs; title: string; lead: string; /** 유학원 대조를 맨 앞에 둘지 */ check?: boolean }) {
  const [fx, ask] = await Promise.all([getFx(), getAsk()]);
  const list = check && ask.data ? named(ask.data) : [];
  return (
    <main>
      <div className="strip"><div id="dday" /><Intake start={today9()} /></div>
      <div className="intro"><h1>{title}</h1>{lead.split("\n").map((l) => <p key={l}>{l}</p>)}</div>
      {ask.data && list.length > 0 && <AgencyCheck list={list} pages={withPage(list).map((x) => x.slug)} weeks={spanWeeks(ask.data)} when={weekText(answersOf(ask.data, "agency"))} />}
      <Calculator initial={inputs} fx={fx} startPlace={startPlace(inputs.pref)} ask={ask.data} askMessage={ask.message} />
      <nav className="block pages" aria-label="AI에게 물은 질문">
        <h2>워홀 준비하며 AI에게 물어볼 만한 질문</h2>
        <p className="under">누르면 AI마다 실제로 한 말과 빠뜨린 것을 볼 수 있어요.</p>
        {QUESTIONS.map((q) => <p key={q.id}><Link href={`/ask/${q.id}`}>{q.text}</Link><GenRankSource href={genrankUrl(q.id)} /></p>)}
      </nav>
    </main>
  );
}
