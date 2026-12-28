import Link from "next/link";
export default function NotFound() {
  return <main><div className="state"><h1>없는 페이지예요</h1><p>첫 화면에서 47개 도도부현 가운데 살 곳을 골라 계산할 수 있어요.</p><p><Link href="/">첫 화면으로</Link></p></div></main>;
}
