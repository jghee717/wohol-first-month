import Link from "next/link";
import homeData from "@/data/homes.json";
import prefs from "@/data/prefs.json";
import { answersIn, ENOUGH, feesIn, gbKo, known, namesIn, offerOf, pairFinding, PAIRS, plansIn, type Lang, type PairData, type PairId } from "@/lib/pair";
import { yen } from "@/lib/format";
import type { Home } from "@/lib/types";
import { cardFinding, cardSaid, cardsIn } from "@/lib/idcard";
import CardTable from "./CardTable";
import CopyButton from "./CopyButton";
import { Brand, PairSource } from "./GenRankSource";

const TAB = { home: "집 구하기", study: "교육", work: "일자리", agency: "유학원", todo: "할 일" } as const;
const NEXT = { house: ["/#home", "이 회사들의 집을 월세와 위치로 보기"], sim: ["/#todo", "도착 후 휴대폰 개통 순서 보기"], job: ["/#work", "가까운 아르바이트 공고 보기"] } as const;

/** 한국어와 일본어로 짝지어 물은 질문 하나를 나란히 견준다 */
export default function PairPage({ data, message, id }: { data: PairData | null; message: string | null; id: PairId }) {
  const q = PAIRS.find((x) => x.id === id)!;
  const side = (lang: Lang) => ({ all: data ? answersIn(data, id, lang) : [], names: data ? namesIn(data, id, lang) : [] });
  const ko = side("ko"), ja = side("ja"), both = ja.names.filter((n) => ko.names.some((k) => k.name === n.name)).map((n) => n.ko ?? n.name);
  const only = (a: typeof ko, b: typeof ko) => a.all.filter((x) => !b.all.some((y) => y.name === x.name)).map((x) => x.name).join(", ");
  const plans = data && id === "sim" ? plansIn(data) : null;
  const fees = plans ? feesIn(data!).filter((f) => f.count > 1) : [];
  const rents = data && id === "house" ? prefs.map((p, i) => ({ ko: p.ko, o: offerOf(data, homeData as unknown as Home[], i + 1) })).filter((x) => x.o).sort((a, b) => b.o!.n - a.o!.n) : [];
  const said = data && cardSaid(data), cards = data && id !== "house" && cardsIn(data, id).list.length ? id : null;
  const without = ja.names.filter((n) => n.count > ja.all.length / 2 && !known(n.name)?.by && n.name !== "ひつじ不動産").map((n) => n.ko ?? n.name);
  const column = (lang: Lang, x: typeof ko) => (
    <div>
      <h3>{lang === "ko" ? "한국어로 물으면" : "일본어로 물으면"}</h3>
      <p className="q" lang={lang}>{lang === "ko" ? q.ko : q.ja}</p>
      <ol>{x.names.filter((n) => n.count > 1).slice(0, 6).map((n) => <li key={n.name}><Brand name={n.ko ?? n.name} href={n.url} /><small>{x.all.length}곳 중 {n.count}곳</small></li>)}</ol>
      <p className="under">AI {x.all.length}곳, {x.all[0]?.week} 주 측정. <PairSource q={id} lang={lang} /></p>
    </div>
  );
  return (
    <main>
      <div className="intro">
        <h1>{(data && pairFinding(data, id)) ?? `일본 ${q.short} 추천`}</h1>
        <p>GenRank가 뜻이 비슷한 질문을 한국어와 일본어로 AI에게 물은 답이에요. 한국어 질문에는 일본이라는 말이 없어서 주로 한국 회사가 나와요. {both.length ? `두 언어의 답에 같이 나온 이름은 ${both.join(", ")}뿐이에요.` : "두 언어의 답에 같이 나온 이름은 한 곳도 없어요."}</p>
      </div>
      {ja.all.length ? (
        <section className="block">
          <h2>비슷한 질문, 다른 답</h2>
          <div className="langs">{column("ko", ko)}{column("ja", ja)}</div>
          {cards && <>
            <h3 className="sub">{(cards === "sim" && cardFinding(data!)) || "재류카드로 바로 쓸 수 있을까"}</h3>
            {said && <p>{said.said ? `통신사와 알바 앱을 추천한 일본어 답 ${said.all}개 가운데 ${said.said}개만 재류카드를 말했어요.` : `통신사와 알바 앱을 추천한 일본어 답 ${said.all}개 가운데 재류카드를 말한 답은 없었어요.`} 질문에 외국인이라는 말은 없었어요.</p>}
            <CardTable data={data!} q={cards} />
          </>}
          {plans && <>
            <h3 className="sub">일본어 답에 나온 한 달 요금</h3>
            <table className="fees">
              <thead><tr><th scope="col">회사와 용량</th><th scope="col">요금</th><th scope="col">말한 AI</th></tr></thead>
              <tbody>{fees.map((f) => <tr key={`${f.brand}${f.yen}`}><th scope="row">{f.ko} {gbKo(f.gb)}<small lang="ja">{f.brand}</small></th><td><b>{f.yen.toLocaleString("ko-KR")}엔</b></td><td>{ja.all.length}곳 중 {f.count}곳</td></tr>)}</tbody>
            </table>
            <p className="under">영수증의 통신비에는 답의 절반 넘게 나온 {plans.list.map((p) => `${p.ko} ${gbKo(p.gb)}`).join(", ")} 요금을 넣었어요. 유심 값과 개통 수수료는 답에 없어 빠져 있어요. 계약 전에 회사 사이트에서 지금 요금을 확인하세요.</p>
          </>}
          {rents.length > 0 && <>
            <h3 className="sub">추천한 회사들의 집은 얼마일까</h3>
            <table className="fees">
              <thead><tr><th scope="col">지역</th><th scope="col">한 달 월세</th><th scope="col">입주비</th></tr></thead>
              <tbody>{rents.map(({ ko: k, o }) => <tr key={k}><th scope="row">{k}<small>집 {o!.n}곳</small></th><td><b>{yen(o!.rent)}</b></td><td>{yen(o!.once)}</td></tr>)}</tbody>
            </table>
            <p className="under">{rents[0].o!.by.join(", ")}가 공개한 쉐어하우스의 금액이에요. 집마다 가장 싼 방을 놓고, 싼 쪽과 비싼 쪽 4분의 1씩을 뺐어요. {ENOUGH}곳이 넘는 지역은 이 월세를 영수증의 처음 값으로 써요.{without.length > 0 && ` ${without.join(", ")}의 집은 아직 목록에 없어요.`}</p>
          </>}
          <details className="how"><summary>이렇게 셌어요</summary><ul>
            <li>이름은 GenRank가 답에서 뽑은 것이고, 같은 회사의 다른 표기는 하나로 셌어요.</li>
            <li>AI 두 곳 이상이 말한 것부터 여섯 곳까지 보여 드려요.</li>
            <li>많이 말한 순서이고 품질 순위가 아니에요.</li>
            <li>이 페이지는 언어마다 답한 AI를 모두 세요. 첫 화면은 두 언어에 모두 답한 AI만 세서 이름 수가 다를 수 있어요.</li>
            <li>한국어 답은 매주, 일본어 답은 매달 재서 잰 주가 다를 때도 있어요.</li>
            {(only(ko, ja) || only(ja, ko)) && <li>답한 AI도 조금 달라요.{only(ko, ja) && ` 한국어에만 있는 AI: ${only(ko, ja)}.`}{only(ja, ko) && ` 일본어에만 있는 AI: ${only(ja, ko)}.`}</li>}
          </ul></details>
        </section>
      ) : <p className="empty paper">{message ?? "이 질문의 일본어 답이 아직 없어요."} <PairSource q={id} /></p>}
      <section className="block ask">
        <h2>일본어로 직접 물어보세요</h2>
        <blockquote lang="ja">{q.ja}</blockquote>
        <p>{q.say}</p>
        <p className="under">“{q.mean}”라는 뜻이에요.</p>
        <CopyButton text={q.ja} label="이 질문 복사해서 AI에게 묻기" />
        <p className="jump"><Link href={NEXT[id][0]}>{TAB[q.tab]} 메뉴에서 {NEXT[id][1]}</Link></p>
      </section>
      <nav className="block pages" aria-label="다른 질문"><h2>다른 질문</h2>{PAIRS.filter((x) => x.id !== id).map((x) => <p key={x.id}><Link href={`/ask/${x.page}`}>일본 {x.short} 추천<small lang="ja">{x.ja}</small></Link></p>)}<p><Link href="/ask/agency">워홀 유학원 추천</Link></p></nav>
    </main>
  );
}
