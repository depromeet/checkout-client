import { useEffect } from 'react';

import { readAppVersion } from '@checkout/shared';

/**
 * 화면 왼쪽 끝에서 이 너비(px) 안에 닿은 손가락은 밀어서 뒤로 가기로 본다.
 * iOS 는 24px 에서 시작한 밀기도 받고 28px 부터는 받지 않아(iPhone 14 실측, #490) 화면 좌우 여백(20~22px)보다 넓다.
 * 여백에 붙은 버튼 · 체크 상자는 넘친 만큼 왼쪽 끝이 안 눌리니 더 넓히지 않는다.
 */
const EDGE_WIDTH = 28;

interface BlockEdgeSwipeOptions {
  /** 왼쪽 끝에 걸친 버튼 · 체크 상자를 누를 수 있게 둔다 */
  keepsControlTap?: boolean;
  /** 머리(`<header>`)의 버튼만 누를 수 있게 둔다 — 본문 버튼까지 남기면 거기서 시작한 밀기가 샌다 */
  keepsHeaderTap?: boolean;
}

/**
 * iOS 앱에서 왼쪽 끝을 밀어 뒤로 가는 것을 막는다. 쓰는 곳은 다섯이다.
 * - 하단 탭이 있는 화면(`CurrentTabBottomNav`) — 앞 기록이 다른 탭이라, 밀면 하단 탭째 밀리며 다른 탭으로 간다.
 * - 열린 창 · 시트(`useModalDialog`) — 창을 띄운 채 뒤 화면이 밀리지 않게 한다. 닫기는 창의 버튼으로 한다(#387).
 * - 약관 동의(`SignupConsentHeader`) — 왼쪽 위 뒤로 가기는 로그인을 지우고 나가는데, 밀면 그것을 건너뛰어 다시 약관 동의로 돌아온다.
 * - 링크 고르기(`useExitGuard`) · 상세에서 메모를 쓰는 중(`useLeaveGuard`) — 밀면 뒤 화면이 따라오다 확인 창이 떠 어색하다. 나가기는 왼쪽 위 뒤로 가기로만 한다.
 * 앱에서 밀기를 끄지 않고 여기서 막는다. iOS 는 밀기가 켜진 화면만 떠날 때 사진을 찍어, 끄면 그 위 화면(목록 등)에서 밀 때 뒤가 하얗다.
 * iOS 는 `touchstart` 를 취소하면 밀기를 시작하지 않는다. 막는 너비 안에서는 누르기 · 스크롤 시작도 같이 막힌다.
 * 왼쪽 끝에 버튼 · 체크 상자가 걸친 화면은 `keepsControlTap` 으로 그 위의 터치를 남긴다. 거기서 시작한 밀기는 막지 못한다.
 */
export function useBlockEdgeSwipe(
  isBlocked: boolean,
  {
    keepsControlTap = false,
    keepsHeaderTap = false,
  }: BlockEdgeSwipeOptions = {},
) {
  useEffect(() => {
    if (!isBlocked || !isIosApp()) return;
    const handleTouchStart = (event: TouchEvent) => {
      const [touch] = event.touches;
      if (touch === undefined || touch.clientX >= EDGE_WIDTH) return;
      // 체크 상자는 상자를 감싼 `label` 로 찾는다 — 상자 바로 위아래를 눌러도 켜진다
      if (keepsControlTap && isOn(event.target, 'button, label')) return;
      if (keepsHeaderTap && isOn(event.target, 'header button')) return;
      event.preventDefault();
    };
    // passive 면 취소할 수 없다. 열린 창 안에서 멈춘 이벤트도 받게 내려가는 길(capture)에서 듣는다
    const options = { passive: false, capture: true };
    document.addEventListener('touchstart', handleTouchStart, options);
    return () =>
      document.removeEventListener('touchstart', handleTouchStart, options);
  }, [isBlocked, keepsControlTap, keepsHeaderTap]);
}

function isOn(target: EventTarget | null, selector: string) {
  return target instanceof Element && target.closest(selector) !== null;
}

/** Android 앱의 뒤로 가기는 OS 가 받아 웹이 막을 수도, 막을 일도 없다 */
function isIosApp() {
  const { userAgent } = window.navigator;
  return readAppVersion(userAgent) !== null && !userAgent.includes('Android');
}
