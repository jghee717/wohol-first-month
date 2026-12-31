import CopyButton from "./CopyButton";
import ShareButton from "./ShareButton";
import { Brand, GenRankSource } from "./GenRankSource";
import { askAgency, type Named } from "@/lib/agency";

/** ["2026-12-06","2026-12-20"] → "12월 6·20일 주" */
const weeksKo = (w: string[]) => `${[...new Set(w.map((x) => x.slice(5, 7)))].map((m) => `${Number(m)}월 ${w.filter((x) => x.slice(5, 7) === m).map((x) => Number(x.slice(8))).join("·")}일`).join(", ")} 주`;

/** 유학원 한 곳의 대조 결과와 다음에 할 일. 유학원 메뉴와 유학원 페이지가 같이 쓴다 */
export default function AgencyResult({ x, path, children }: { x: Named; path: string; /** 이름이 없을 때 이어서 보여 줄 지정 기관 */ children: React.ReactNode }) {
  const found = `${x.name}: 일본 공관의 비자 접수 명단에 같은 이름이 ${x.agent ? "있어요" : "없어요"}`;
  return (
    <>
      {x.agent ? (
        <p><strong>명단에 있어요.</strong> 비자 서류를 직접 접수할 수 있는 곳이에요. {x.agent.addr} <a href={`tel:${x.agent.tel}`}>{x.agent.tel}</a></p>
      ) : (
        <p><strong>명단에 같은 이름이 없어요.</strong> 비자 접수는 지정 기관에 바로 맡겨도 돼요. 이 유학원에 맡기고 싶다면 접수를 어디서 하는지 물어보세요.</p>
      )}
      {x.said.length > 0 && <p className="under">{x.url && <><Brand name={`GenRank.com에서 ${x.name} 보기`} href={x.url} />. </>}추천한 AI: {x.said.map((s) => `${s.ai} (${weeksKo(s.weeks)})`).join(", ")}. <GenRankSource q="agency" /></p>}
      <div className="two">
        {!x.agent && <CopyButton text={askAgency(x.name)} label="물어볼 말 복사" />}
        <ShareButton path={path} text={found} />
      </div>
      {!x.agent && children}
    </>
  );
}
