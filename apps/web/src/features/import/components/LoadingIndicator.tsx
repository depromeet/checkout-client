/**
 * 정리 상태 카드의 로딩 표시 — 디자인 시스템 Patterns `Import Card` 의 `Loading Indicator`(14 × 14) SVG 를 그대로 옮겼다.
 * 디자인 시스템에 공용 컴포넌트로 등록되지 않아 가져오기 폴더에 둔다(C-06).
 * 보이는 동안 계속 돈다. 움직임 줄이기를 켠 사용자에게는 돌지 않는다.
 * ⚠️ C-56 예외: Loading Indicator 바퀴(#CDD1D5) · 도는 호(#256EF4) — 토큰 파일에 없어 시안 값 그대로 쓴다
 */
export function LoadingIndicator() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      className="shrink-0 motion-safe:animate-spin"
    >
      <rect
        x="1"
        y="1"
        width="12"
        height="12"
        rx="6"
        strokeWidth="2"
        stroke="#CDD1D5"
      />
      <path
        d="M8.04189 12.9088C6.79406 13.1289 5.50861 12.9482 4.36977 12.3928C3.23093 11.8373 2.29717 10.9356 1.70231 9.81683"
        strokeWidth="2"
        strokeLinecap="round"
        stroke="#256EF4"
      />
    </svg>
  );
}
