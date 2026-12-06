// 컬렉션 탭 메인 — 탭 연결만 해 둔 빈 페이지다(이슈 #12).
// 화면 내용과 하위 화면(저장물 목록 · 저장물 상세, INSIGHT-01~06)은 컬렉션 담당이 만든다. 하위 경로는 `@/lib/routes` 의 `ROUTES` 에 더한다.
export default function CollectionPage() {
  return <h1 className="sr-only">컬렉션</h1>;
}
