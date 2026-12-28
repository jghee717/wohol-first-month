import Link from "next/link";
import type { Inputs } from "@/lib/calc";
import { getFx } from "@/lib/fx";
import { startPlace } from "@/lib/plans";
import Calculator from "./Calculator";
import { answersOf, genrankUrl, neverSaid, QUESTIONS, weekText } from "@/lib/ask";
import { GenRankSource } from "./GenRankSource";
import { getAsk } from "@/lib/genrank";

export default async function HomeView({ inputs, title, lead }: { inputs: Inputs; title: string; lead: string }) {
  const [fx, ask] = await Promise.all([getFx(), getAsk()]);
  const line = ask.data && neverSaid(ask.data);
  return (
    <main>
      <div className="intro"><h1>{title}</h1>{lead.split("\n").map((l) => <p key={l}>{l}</p>)}
        {ask.data && line && (
          <div className="lead">
            <p><strong>{line}</strong><br />빠진 금액은 여기서 미리 계산해 드려요.</p>
            <p className="under">{weekText(answersOf(ask.data, "agency"))}. <GenRankSource href={genrankUrl("agency")} /> <Link className="src" href="/ask/agency">AI별 답 보기</Link></p>
          </div>
        )}
      </div>
      <Calculator initial={inputs} fx={fx} startPlace={startPlace(inputs.pref)} ask={ask.data} askMessage={ask.message} />
      <nav className="block pages" aria-label="AI에게 물은 질문">
        <h2>워홀 준비하며 AI에게 물어볼 만한 질문</h2>
        {QUESTIONS.map((q) => <p key={q.id}><Link href={`/ask/${q.id}`}>{q.text}</Link></p>)}
      </nav>
    </main>
  );
}
