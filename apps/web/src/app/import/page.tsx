// 가져오기 탭 메인 — 탭 연결만 해 둔 빈 페이지다(이슈 #12).
// 화면 내용과 저장 시트 · 하위 화면(IMPORT-01~06)은 가져오기 담당이 만든다. 하위 경로는 `@/lib/routes` 의 `ROUTES` 에 더한다.
export default function ImportPage() {
  return <h1 className="sr-only">가져오기</h1>;
}
