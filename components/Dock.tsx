const PATH = {
  bill: "M6 3v18l2-1.5 2 1.5 2-1.5 2 1.5 2-1.5 2 1.5V3l-2 1.5L14 3l-2 1.5L10 3 8 4.5zM9 9h6M9 13h6",
  home: "M4 11l8-7 8 7v9H4zM10 20v-6h4v6",
  study: "M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14",
  work: "M4 8h16v11H4zM9 8V5h6v3M4 13h16",
  agency: "M5 4h10l4 4v12H5zM15 4v4h4M8.500 14.500l2.500 2.500 4.500-5",
  todo: "M4 6l1.500 1.500L8 5M4 12l1.500 1.500L8 11M4 18l1.500 1.500L8 17M11 6h9M11 12h9M11 18h9",
} as const;
export type View = keyof typeof PATH;
const ITEMS: { id: View; ko: string }[] = [{ id: "bill", ko: "영수증" }, { id: "home", ko: "집" }, { id: "study", ko: "교육" }, { id: "work", ko: "일자리" }, { id: "agency", ko: "유학원" }, { id: "todo", ko: "할 일" }];

/** 휴대폰의 아래 메뉴. 엄지가 닿는 곳에서 화면을 바꾼다 */
export default function Dock({ view, count, onView }: { view: View; count: Partial<Record<View, number>>; onView: (v: View) => void }) {
  return (
    <nav className="dock" aria-label="메뉴">
      {ITEMS.map((x) => (
        <button key={x.id} type="button" id={`dock-${x.id}`} aria-current={view === x.id ? "page" : undefined} onClick={() => onView(x.id)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={PATH[x.id]} /></svg>
          {x.ko}{count[x.id] ? <b><span className="sr">고른 곳 </span>{count[x.id]}</b> : null}
        </button>
      ))}
    </nav>
  );
}
