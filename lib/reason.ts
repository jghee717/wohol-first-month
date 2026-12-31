import { ApiError } from "./genrank-core";

/** GenRank에서 새 답을 못 받은 까닭. 화면에 그대로 보인다 */
export function reason(e: unknown) {
  const s = e instanceof ApiError ? e.status : 0, name = (e as Error | undefined)?.name;
  if (s === 401 || s === 403) return "GenRank 키가 맞지 않아 새 답을 받지 못했어요.";
  if (s === 429) return "GenRank 호출 한도를 넘었어요. 한 시간 안에 다시 받아요.";
  if (s === 404) return "GenRank에서 해당 질문을 찾지 못했어요.";
  if (s >= 500) return `GenRank 서버에 문제가 있어요(오류 ${s}). 한 시간 안에 다시 받아요.`;
  if (name === "TimeoutError" || name === "AbortError") return "GenRank가 12초 안에 답하지 않았어요. 한 시간 안에 다시 받아요.";
  return "GenRank에 연결하지 못했어요. 한 시간 안에 다시 받아요.";
}
