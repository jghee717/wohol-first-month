/** 이보다 오래 걸리면 기다려 달라고 알리고(ms), 이보다 오래 걸리면 그만 기다린다 */
export const SLOW = 4_000, LIMIT = 20_000;
/** 이 서비스의 서버에서 자료를 못 받은 까닭 */
export const failKo = (e: unknown, online: boolean) => !online ? "인터넷이 끊겨 있어요. 연결한 뒤 다시 눌러 주세요."
  : (e as Error | undefined)?.name === "TimeoutError" ? `${LIMIT / 1000}초를 기다려도 답이 오지 않았어요. 잠시 뒤 다시 눌러 주세요.` : "서버에 연결하지 못했어요. 잠시 뒤 다시 눌러 주세요.";
