import { genrankUrl, question, type QuestionId } from "@/lib/ask";
import { pairOf, pairUrl, type Lang, type PairId } from "@/lib/pair";

/** 숫자가 나온 GenRank 질문 페이지로 바로 간다 */
export const GenRankSource = ({ q }: { q: QuestionId }) => (
  <a className="src gr" href={genrankUrl(q)} target="_blank" rel="noopener noreferrer">출처: GenRank.com {question(q)!.short} 질문</a>
);
/** AI가 말한 이름을 GenRank.com 브랜드 페이지로 잇는다. 주소를 모르는 이름은 글자로만 둔다 */
export const Brand = ({ name, href }: { name: string; href: string | null }) => (
  href ? <a className="brand" href={href} target="_blank" rel="noopener noreferrer" title={`GenRank.com에서 ${name} 보기`}>{name}</a> : <>{name}</>
);
/** 일본어로 물은 GenRank 질문 */
export const PairSource = ({ q, lang = "ja" }: { q: PairId; lang?: Lang }) => (
  <a className="src gr" href={pairUrl(q, lang)} target="_blank" rel="noopener noreferrer">출처: GenRank.com {pairOf(q)!.short} 질문 ({lang === "ja" ? "일본어" : "한국어"})</a>
);
