/**
 * 하단 탭 위에 붙는 화면이 쓰는 자리 — 하단 탭 높이(탭 줄 52 + 아래 안전 영역)는 이 파일 한 곳에만 적는다.
 * 탭 줄 52 는 위아래 `spacing/4` + 칸 44 다(`BottomNavigation` · `BottomNavItem`). 탭 모양이 바뀌어 높이가 달라지면 여기만 고친다.
 * Tailwind 는 소스에 적힌 글자 그대로를 보고 클래스를 만들어, 값을 이어 붙여 만들지 않고 완성된 클래스로 둔다.
 * ⚠️ C-56 예외: 하단 탭 높이 토큰(`bottom-nav/height` 56)이 실제 그림(52)과 달라 그린 값을 그대로 쓴다.
 */
export const ABOVE_BOTTOM_NAV = {
  /** 하단 탭 바로 위 */
  bottom: 'bottom-[calc(52px+env(safe-area-inset-bottom))]',
  /** 하단 탭 위 20 — 떠 있는 버튼(Fab) 자리, 시안 값 */
  fabBottom: 'bottom-[calc(72px+env(safe-area-inset-bottom))]',
  /** 위 `fabBottom` 과 같은 자리를 아래 여백으로 */
  fabPaddingBottom: 'pb-[calc(72px+env(safe-area-inset-bottom))]',
} as const;
