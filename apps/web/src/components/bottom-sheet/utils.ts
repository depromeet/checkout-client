/**
 * 바텀시트 모션 — 시안 `Bottom Sheet` 설명(1팀 파일 Design System 페이지, 2026-12-11 동기화)의 값.
 * "열기 300ms · cubic-bezier(0.32, 0.72, 0, 1) · 닫기 250ms · cubic-bezier(0.4, 0, 1, 1) · 드래그: 손가락을 따라 이동 ·
 *  놓기: 30% 이상 내리거나 빠르게 쓸면 닫힘, 아니면 원위치 (250ms)"
 * 모달 시트(`BottomSheet`)는 닫힘, 가져오기 담기 영역(`SavePanel`)은 접힘이 "닫힘" 자리다.
 */

export const SHEET_OPEN_MOTION = {
  duration: 300,
  easing: 'cubic-bezier(0.32, 0.72, 0, 1)',
};

export const SHEET_CLOSE_MOTION = {
  duration: 250,
  easing: 'cubic-bezier(0.4, 0, 1, 1)',
};

// 원위치 시간은 시안 값, 곡선은 시안에 없어 여는 곡선을 쓴다(제자리로 감속하며 들어가는 움직임이라)
export const SHEET_SETTLE_MOTION = {
  duration: 250,
  easing: SHEET_OPEN_MOTION.easing,
};

/** 움직일 수 있는 거리 중 이만큼 넘게 끌면 반대 자리로 — 시안 "30% 이상" */
export const SHEET_DISMISS_RATIO = 0.3;

/**
 * "빠르게 쓸면"의 빠르기(px/ms) — 시안에 수치가 없어 정했다. 놓기 직전 0.5px/ms(초당 500px) 넘게 움직이고 있었으면 쓸어 넘긴 것으로 본다
 */
export const SHEET_FLICK_VELOCITY = 0.5;

/** 손가락이 이만큼(px) 넘게 움직여야 끌기로 본다 — 이보다 작으면 누르기(탭)다 */
export const SHEET_DRAG_SLOP = 4;

/**
 * 손을 뗄 때 끌기 시작한 자리를 떠나 반대 자리로 갈지 정한다 — 열림에서 끌었으면 닫힘(접힘)으로, 접힘에서 끌었으면 펼침으로.
 * 시안은 열림에서 닫는 쪽만 적었고("30% 이상 내리거나 빠르게 쓸면 닫힘"), 접힘에서 펴는 쪽도 같은 기준을 쓴다.
 * `moved` 는 시작 자리에서 반대 자리 쪽으로 움직인 거리(px, 거꾸로 움직였으면 음수), `range` 는 두 자리 사이 거리,
 * `velocity` 는 반대 자리 쪽으로 움직이던 빠르기(px/ms, 거꾸로면 음수).
 */
export function shouldSettleAway({
  moved,
  range,
  velocity,
}: {
  moved: number;
  range: number;
  velocity: number;
}) {
  if (velocity >= SHEET_FLICK_VELOCITY) return true;
  // 반대쪽으로 쓸어 올리고 있었으면 끈 거리가 넘어도 돌아간다
  if (velocity <= -SHEET_FLICK_VELOCITY) return false;
  return range > 0 && moved / range >= SHEET_DISMISS_RATIO;
}

/** 이 요소를 움직여도 되나 — 동작 줄이기를 켰거나 애니메이션을 못 하는 곳(jsdom)이면 바로 바꾼다 */
export function canAnimateSheet(element: Element) {
  if (typeof element.animate !== 'function') return false;
  if (typeof window.matchMedia !== 'function') return true;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
