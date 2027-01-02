"use client";

import Link from "next/link";
import { SOURCES, type Range, type SourceId } from "@/data/costs";
import { addDays, dayKo, daysTo, icsOf, isDay, planOf, saveIcs } from "@/lib/calendar";
import { useDone } from "@/lib/done";
import { INTAKES, intakePlan, nextIntake, rangeKo } from "@/lib/intake";
import { PAPERS, PAPERS_SRC, papersDone } from "@/lib/papers";
import { placeZoom } from "@/lib/maps";
import type { Place } from "@/lib/types";
import { cardFinding } from "@/lib/idcard";
import type { PairData } from "@/lib/pair";
import CardTable from "./CardTable";
import MapView from "./MapView";

type Item = { id: string; t: string; d: string; bring?: string; src: SourceId[] };
const BEFORE: Item[] = [
  { id: "visa", t: "비자 신청", d: "서울과 부산 관할은 일본 공관이 지정한 대행기관에 맡겨야 하고, 제주는 2026년까지 총영사관에 직접 냈어요.", src: ["embassy", "whic"] },
  { id: "house", t: "집 정하기", d: "고른 집에 빈방이 있는지, 언제부터 들어갈 수 있는지 업체에 물어보세요.", src: [] },
  { id: "insure", t: "보험 가입", d: "일본에 머무는 기간에 맞춰 들어요. 출국한 뒤에도 가입할 수 있는지는 보험사마다 다를 수 있으니 떠나기 전에 확인하세요.", src: ["insurance"] },
];
const ARRIVE: Item[] = [
  { id: "card", t: "공항에서 재류카드 받기", d: "신치토세, 센다이, 나리타, 하네다, 주부, 간사이, 고베, 히로시마, 후쿠오카, 나하 공항에서는 입국할 때 바로 줘요. 다른 공항으로 들어가면 전입신고를 한 뒤 집으로 와요. 만 16세 이상은 늘 들고 다녀야 해요.", src: ["airport", "guide"] },
  { id: "address", t: "전입신고", d: "살 집이 정해지면 14일 안에 구청이나 시청에 신고해요. 휴대폰과 은행에 필요한 주소가 이때 재류카드에 적혀요.", bring: "재류카드", src: ["guide"] },
  { id: "nhi", t: "국민건강보험 가입", d: "직장 건강보험이 없으면 구청이나 시청에서 가입해요. 전년 소득이 적으면 보험료가 줄 수 있어요. 소득을 신고해야 줄어드니 창구에서 함께 물어보세요.", bring: "재류카드", src: ["guide"] },
  { id: "pension", t: "국민연금 가입", d: "만 20세부터 59세까지는 가입해야 해요. 소득이 적으면 같은 창구에서 면제나 납부유예를 신청할 수 있어요.", bring: "재류카드", src: ["guide", "pensionExempt"] },
  { id: "number", t: "마이넘버카드 신청", d: "전입신고 때 함께 신청할 수 있고, 처음은 무료예요. 재류카드와 합친 한 장짜리 카드(특정 재류카드)도 이때 수수료 없이 신청할 수 있어요. 알바 앱 타이미처럼 마이넘버카드나 이 카드가 있어야 쓰는 곳이 있어요. 그때 못 하면 마이넘버카드 신청서가 집으로 와요.", src: ["guide", "card"] },
  { id: "phone", t: "휴대폰 개통", d: "계약할 때 본인 확인을 하고, 요금 낼 방법이 있어야 해요. 대신 계약해 주겠다는 사람에게 신분증을 맡기지 마세요.", bring: "재류카드, 신용카드나 일본 은행 카드·통장", src: ["guide"] },
  { id: "bank", t: "은행 계좌 만들기", d: "현금카드는 나중에 집으로 와요. 은행마다 조건이 달라서 가기 전에 확인하세요.", bring: "재류카드, 도장(사인으로 되는 곳도 있음), 사원증이나 학생증", src: ["guide"] },
];
const LEAVE: Item[] = [
  { id: "moveout", t: "전출신고", d: "일본을 떠나기 전에 살던 곳의 구청이나 시청에 신고해요.", src: ["guide"] },
  { id: "close", t: "은행 계좌 해지", d: "더 쓰지 않는 계좌는 떠나기 전에 해지해요.", src: ["guide"] },
  { id: "refund", t: "낸 연금 돌려받기 (탈퇴일시금)", d: "연금을 6개월 이상 냈다면 출국한 뒤 2년 안에 청구할 수 있어요. 안 낸 기간은 세지 않아요. 다른 조건도 있으니 떠나기 전에 공식 안내를 확인하세요.", src: ["refund"] },
];

export default function Todo({ phone, pairs, place, leave, now, onLeave }: { /** AI가 일본어 답에서 말한 알뜰폰 요금 */ phone: Range | null; /** 일본어로 물은 질문의 답 */ pairs: PairData | null; place: Place; leave: string; now: string; onLeave: (d: string) => void }) {
  const plan = isDay(leave) ? planOf(leave) : [];
  /** 이미 일본에 있는 사람에게는 떠나기 전 날짜를 보여 주지 않는다 */
  const there = !!now && plan.length > 0 && leave < now;
  const ahead = there ? plan.filter((p) => !BEFORE.some((x) => x.id === p.id)) : plan;
  const when = (id: string) => ahead.find((p) => p.id === id);
  const [done, toggle] = useDone();
  const left = (day: string) => { const n = daysTo(now, day); return n > 0 ? `${n}일 남음` : n === 0 ? "오늘" : "지난 날짜"; };
  const calendar = () => saveIcs(icsOf(there ? ahead.filter((p) => p.day >= now) : plan, now), "워홀-할-일.ics");
  // 출국일을 넣으면 위의 버튼이 접수일까지 함께 저장하므로 그때는 숨긴다
  const intake = now && !plan.length ? nextIntake(now) : null;
  const items = (list: Item[]) => (
    <ol className="todo">
      {list.map((x) => (
        <li key={x.id}>
          <label><input type="checkbox" checked={done.includes(x.id)} onChange={() => toggle(x.id)} /><span>{x.t}</span></label>
          {when(x.id) && now && <p className="when"><b>{dayKo(when(x.id)!.day)}</b> {left(when(x.id)!.day)}{when(x.id)!.note && <small>{when(x.id)!.note}</small>}</p>}
          <p>{x.d}</p>
          {x.id === "visa" && <>
            <table className="fees">
              <thead><tr><th scope="col">2027년</th><th scope="col">접수</th><th scope="col">결과 발표</th></tr></thead>
              <tbody>{INTAKES.map((t) => <tr key={t.q}><th scope="row">{t.q}분기</th><td>{rangeKo(t)}</td><td>{dayKo(t.result)}</td></tr>)}</tbody>
            </table>
            <p className="under">일본대사관이 발표한 날짜예요. 마지막 날은 몰리니 피하세요. 부산 총영사관은 아직 2027년 날짜를 올리지 않아서, 부산 관할은 맡길 기관에 물어보세요.</p>
          </>}
          {x.id === "visa" && <div className="papers" id="papers">
            <h3>비자 서류 <b>{PAPERS.length}가지 중 {papersDone(done)}가지 챙김</b></h3>
            <ul>{PAPERS.map((p) => <li key={p.id}><label><input type="checkbox" checked={done.includes(p.id)} onChange={() => toggle(p.id)} /><span><b>{p.t}</b>{p.d && <small>{p.d}</small>}</span></label></li>)}</ul>
            <p className="under">하나라도 빠지면 불합격이라고 안내해요. 군 복무나 일본어 자격 증명은 해당하면 더 내요. <a className="src" href={PAPERS_SRC.url} target="_blank" rel="noopener noreferrer">일본대사관 제출 자료</a></p>
          </div>}
          {x.id === "visa" && intake && <>
            <button type="button" className="more" onClick={() => saveIcs(icsOf(intakePlan(intake), now), "워홀-비자-접수일.ics")}>접수일을 내 달력에 저장</button>
            <p className="under">받은 파일을 열면 {intake.q}분기 접수 시작일, 마감일, 결과 발표일이 달력에 들어가고, 하루 전에 알려 줘요.</p>
          </>}
          {x.id === "phone" && phone && <p>일본어로 물은 AI가 많이 말한 알뜰폰 요금은 월 {phone.lo.toLocaleString("ko-KR")}~{phone.hi.toLocaleString("ko-KR")}엔이에요. <Link href="/ask/japan-sim">회사와 용량별로 보기</Link></p>}
          {x.id === "phone" && pairs && cardFinding(pairs) && <details className="how" id="card"><summary>{cardFinding(pairs)}</summary><CardTable data={pairs} q="sim" /></details>}
          {x.bring && <p>가져갈 것: {x.bring}</p>}
          {x.src.length > 0 && <p className="under">{x.src.map((s) => <a key={s} className="src" href={SOURCES[s].url} target="_blank" rel="noopener noreferrer">{SOURCES[s].name}</a>)}</p>}
        </li>
      ))}
    </ol>
  );
  return (
    <>
      <section className="block" id="plan">
        <h2>출국 전 할 일</h2>
        <p>출국일을 넣으면 언제까지 해야 하는지 날짜를 잡아 드려요. 이미 떠났다면 떠난 날을 넣으세요. 오늘 얼마가 남아 있어야 하는지 영수증에 보여 드려요.</p>
        <div className="leave">
          <label htmlFor="leave">출국일</label>
          <input id="leave" type="date" value={leave} min={now ? addDays(now, -364) : undefined} onChange={(e) => onLeave(e.target.value)} />
          {plan.length > 0 && now && <strong>{daysTo(now, leave) > 0 ? `${daysTo(now, leave)}일 남았어요` : daysTo(now, leave) === 0 ? "오늘이에요" : `떠난 지 ${daysTo(leave, now)}일 됐어요`}</strong>}
        </div>
        {now && ahead.some((p) => p.day >= now) && <>
          <button type="button" className="main" onClick={calendar}>할 일 날짜를 내 달력에 저장</button>
          <p className="under">받은 파일을 열면 날짜가 달력에 들어가고, 하루 전에 알려 줘요.{!there && plan[0].day < now && " 비자 접수가 이미 지났다면 출국일을 다음 접수 뒤로 잡아야 해요."}</p>
        </>}
        {items(BEFORE)}
      </section>
      <section className="block" id="arrive">
        <h2>도착 후 할 일</h2>
        <p>위에서부터 차례로 하면 돼요. 체크한 것은 이 기기에 저장돼요.</p>
        {items(ARRIVE)}
        <MapView what="役所" title={`${place.ko ?? place.ja} 구청·시청`} place={place} zoom={placeZoom(place)} note=". 사는 곳을 맡은 구청이나 시청에서만 신고할 수 있어요." />
      </section>
      <section className="block">
        <h2>일본을 떠나기 전 할 일</h2>
        {items(LEAVE)}
      </section>
    </>
  );
}
