/**
 * 로딩 표시 — 디자인 시스템 Patterns `Import Card` 의 `Loading Indicator`(14 × 14) SVG 를 그대로 옮겼다.
 * 가져오기 카드(14) · [링크 담기] 저장 중(20, 시안 2787:17532)과 저장물 상세 임베드 불러오는 중(24, 시안 2982:44035)이 같이 써 공용에 둔다(C-06).
 * 크기만 다르고 그림은 같아 `size` 로 고른다 — 기본은 처음 시안의 14.
 * 보이는 동안 계속 돈다. 움직임 줄이기를 켠 사용자에게는 돌지 않는다.
 * ⚠️ C-56 예외: Loading Indicator 바퀴(#CDD1D5) · 도는 호(#256EF4) — 토큰 파일에 없어 시안 값 그대로 쓴다
 */
type LoadingIndicatorSize = 14 | 20 | 24;

interface LoadingIndicatorProps {
  size?: LoadingIndicatorSize;
}

export function LoadingIndicator({ size = 14 }: LoadingIndicatorProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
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
