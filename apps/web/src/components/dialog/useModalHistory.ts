'use client';

import { useEffect, useEffectEvent, useRef } from 'react';

import { sendToApp } from '@/lib/app-bridge';

/**
 * 휴대폰 뒤로 가기(Android 버튼 · 제스처, iOS 왼쪽 끝 밀기 — 앱의 창 · 시트는 밀기를 막는다)가 페이지 대신 열린 창 · 시트 · 메뉴를 닫도록 방문 기록에 칸을 쌓는다.
 * `open` 이 켜져 있는 동안 칸을 쥐고, 뒤로 가기로 그 칸이 걷히면 `onBack` 을 부른다 — 실제로 닫는 일은 부모가 `open` 을 내릴 때 한다(C-22).
 * `<dialog>` 에 묶이지 않는다 — `useModalDialog`(`Dialog` · `BottomSheet`)와 공용 `Menu` 를 여는 쪽이 같이 쓴다. 기록 규칙:
 * - 칸은 열린 것 수와 상관없이 하나다. 맨 위 기록의 `history.state` 에 표시(`MODAL_HISTORY_KEY`)가 있으면 그것이 우리 칸이고,
 *   열 때 맨 위가 이미 우리 칸이면 새로 쌓지 않고 이어 쓴다 — 엄격 모드가 효과를 두 번 돌려도 칸은 하나이고,
 *   창 → 창(메뉴 → 창 포함)으로 넘어갈 때는 앞 것의 칸을 뒤 것이 넘겨받는다.
 * - 뒤로 가기로 우리 칸이 걷히면(popstate) 열린 것을 모두 닫는다.
 * - 부모가 닫기를 막아(담는 중 · 탈퇴 요청 중) 그대로 열려 있으면 걷힌 칸으로 되돌아간다 — 안 그러면 다음 뒤로 가기가 창이 아니라 페이지를 넘긴다(#387).
 * - 버튼 · Esc · 바깥 눌러 닫으면 같은 렌더의 효과가 다 돈 뒤(마이크로태스크) 맨 위가 아직 우리 칸이고 열린 것이 하나도 없을 때만 `history.back()` 으로 걷는다.
 *   `back()` 은 비동기라 바로 부르면 같은 렌더에서 열린 다음 창이 그 뒤로 가기를 받아 닫힌다 — 다음 창이 열려 있으면 걷지 않고 넘겨준다.
 * - 열린 채 화면째 사라지면(다른 페이지로 이동 · 탈퇴 완료 화면으로 바뀜) 걷지 않는다 — 걷으면 그 화면이 쌓은 기록과 엇갈려 이동이 취소된다.
 *   열린 채 화면을 옮기는 곳은 `leaveModalHistory` 로 칸을 먼저 걷고 옮긴다.
 * 앱에는 열리고 닫힌 것을 알린다(결정 기록 0020) — 누르지 않아도 저절로 열린 창(저장 방법 안내)의 칸은 Android 웹뷰의 뒤로 가기가 건너뛰어 앱이 닫힌다.
 * 앱은 열려 있는 동안 웹뷰의 뒤로 가기 대신 페이지의 `history.back()` 을 부른다 — 이것은 칸을 건너뛰지 않아 위 규칙대로 닫힌다(#431).
 * 열린 것 목록을 모듈 변수로 따로 들지 않고(C-27) 브라우저가 이미 가진 상태 — 맨 위 기록의 표시와 열린 `<dialog>` · 그려진 메뉴 판 등(`OPEN_HOLDER_SELECTOR`) — 만 본다.
 */
export function useModalHistory(open: boolean, onBack: () => void) {
  // 열려 있었는지 — 처음부터 닫힌 채 그려진 것은 칸을 걷지 않는다
  const wasOpenRef = useRef(false);
  const handleBack = useEffectEvent(onBack);

  // 방문 기록은 브라우저 쪽 상태라 효과에서 맞춘다(C-18)
  useEffect(() => {
    if (!open) {
      if (wasOpenRef.current) queueMicrotask(releaseModalHistory);
      wasOpenRef.current = false;
      return;
    }
    wasOpenRef.current = true;
    // Next 는 pushState 를 가로채 자기 라우터 값을 함께 담는다 — 주소는 그대로라 화면은 안 바뀐다
    if (!isModalHistoryEntry(window.history.state))
      window.history.pushState({ [MODAL_HISTORY_KEY]: true }, '');
    const { href } = window.location;
    let restoreTimer: number | undefined;
    const handlePopState = (event: PopStateEvent) => {
      if (isModalHistoryEntry(event.state)) return;
      handleBack();
      // 부모가 닫았으면 이 효과가 정리되며 타이머도 취소된다. 주소가 바뀌었으면 화면을 옮긴 것이라 되돌아가지 않는다
      window.clearTimeout(restoreTimer);
      restoreTimer = window.setTimeout(() => {
        if (window.location.href === href) restoreModalHistory();
      });
    };
    window.addEventListener('popstate', handlePopState);
    sendToApp({ type: 'MODAL_OPENED' });
    // 열린 채 문서째 떠나면(로그인이 풀려 로그인 화면으로) 효과가 정리되지 않는다 — 앱이 열린 줄 알고 있지 않게 여기서 알린다
    window.addEventListener('pagehide', notifyModalClosed);
    return () => {
      window.clearTimeout(restoreTimer);
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('pagehide', notifyModalClosed);
      queueMicrotask(notifyIfAllClosed);
    };
  }, [open]);
}

/**
 * 열린 채 화면을 옮길 때 — 쌓은 칸을 먼저 걷고(뒤로 가기가 끝난 뒤) `navigate` 를 부른다.
 * 칸을 남긴 채 옮기면 옮긴 화면에서 뒤로 가기를 한 번 더 눌러야 하거나 떠난 화면(지운 저장물 상세)으로 돌아간다.
 * 걷히면서 열린 것은 뒤로 가기로 닫힌다. 맨 위가 우리 칸이 아니면 바로 옮긴다.
 */
export function leaveModalHistory(navigate: () => void) {
  if (!isModalHistoryEntry(window.history.state)) {
    navigate();
    return;
  }
  window.addEventListener('popstate', () => navigate(), { once: true });
  window.history.back();
}

const MODAL_HISTORY_KEY = 'modalDialog';

/**
 * 칸을 넘겨받을 수 있는 열린 것 — 열린 `<dialog>`(닫히는 모션 중인 창은 빼고) · 그려진 메뉴 판 · 창이 아닌데 칸을 쥐는 화면(`data-modal-history`, 온보딩 2장부터).
 * 공용 `Menu` 는 열려 있을 때만 그린다 — 그려진 `role="menu"` 판을 열린 메뉴로 센다.
 */
const OPEN_HOLDER_SELECTOR =
  'dialog[open]:not([data-modal-closing]), [role="menu"], [data-modal-history]';

/** 기록 칸이 우리가 쌓은 칸인지 */
function isModalHistoryEntry(state: unknown) {
  return (
    typeof state === 'object' &&
    state !== null &&
    MODAL_HISTORY_KEY in state &&
    state[MODAL_HISTORY_KEY] === true
  );
}

/**
 * 뒤로 가기로 걷힌 우리 칸으로 되돌아간다. 새로 쌓지 않는다 — Chromium 은 누르지 않고 쌓은 칸을 뒤로 가기에서 건너뛰어,
 * Android 앱에서는 창이 열린 채 앱이 닫힌다(실기기 확인). `forward()` 는 비동기라 그사이 창이 닫혔으면 돌아온 칸을 걷는다.
 * 칸이 걷힌 사이 위의 확인 창이 닫히며 앱에 닫혔다고 알렸을 수 있다 — 아직 쥐고 있으면 열렸다고 다시 알린다(안 그러면 다음 뒤로 가기에 앱이 닫힌다).
 */
function restoreModalHistory() {
  if (isModalHistoryEntry(window.history.state)) return;
  window.addEventListener(
    'popstate',
    () => {
      releaseModalHistory();
      if (isModalHistoryHeld()) sendToApp({ type: 'MODAL_OPENED' });
    },
    { once: true },
  );
  window.history.forward();
}

function notifyModalClosed() {
  sendToApp({ type: 'MODAL_CLOSED' });
}

/** 하나가 닫혔을 때 — 남은 창이 칸을 쥐고 있거나(시트 위의 중복 창만 닫음) 다음 창이 이어받았으면 아직 열린 것이다 */
function notifyIfAllClosed() {
  if (!isModalHistoryHeld()) notifyModalClosed();
}

/** 맨 위가 우리 칸이고 그 칸을 쥔 열린 것이 있나 */
function isModalHistoryHeld() {
  return (
    isModalHistoryEntry(window.history.state) &&
    document.querySelector(OPEN_HOLDER_SELECTOR) !== null
  );
}

/** 버튼 · Esc · 바깥 눌러 닫은 뒤 — 맨 위가 아직 우리 칸이고 칸을 넘겨받을 열린 것이 없으면 걷는다 */
function releaseModalHistory() {
  // 이미 뒤로 가기로 걷혔거나, 열린 채 다른 칸이 위에 쌓였다(화면 이동) — 걷으면 그 이동이 취소된다
  if (!isModalHistoryEntry(window.history.state)) return;
  // 같은 렌더에서 다음 창 · 메뉴가 열렸다 — 칸을 그쪽에 넘겨준다
  if (document.querySelector(OPEN_HOLDER_SELECTOR) !== null) return;
  window.history.back();
}
