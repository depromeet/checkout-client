'use client';

/**
 * 휴대폰 키보드가 열렸는지를 `<html data-keyboard-open>` 으로, 키보드 위 보이는 영역을 CSS 변수로 알린다(#179).
 * 하단 탭은 이 표시로 숨고(`AppBottomNav`), 안에서 스크롤하는 화면(채팅)은 보이는 영역에 붙는다(globals.css).
 * 판단은 `isKeyboardOpen` — 포커스만이 아니라 보이는 높이(`visualViewport`)가 실제로 줄었는지 본다.
 * 그리는 것은 없다. 루트 레이아웃에 한 번 둔다.
 */
import { useEffect } from 'react';

import { isKeyboardOpen, isTextEntry } from '@/features/navigation/utils';

// 화면 키보드는 손가락 기기에만 있다 — 마우스 기기(데스크톱)는 글 칸 포커스 중 창 높이를 줄여도 열림으로 보지 않는다(#158 과 같은 조건)
const COARSE_POINTER = '(pointer: coarse)';

export function KeyboardViewport() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (viewport === null) return;
    const root = document.documentElement;
    // 화면에 실제로 보이는 높이 — 두 손가락으로 확대하면 visualViewport.height 가 배율만큼 줄어, 배율을 곱해 확대를 키보드로 보지 않는다
    const screenHeight = () => viewport.height * viewport.scale;
    // 키보드 없이 보이던 높이 — 글 칸에 포커스가 없을 때마다 다시 잰다(화면 돌리기 · 주소창 접힘)
    let fullHeight = screenHeight();
    let frame = 0;

    const update = () => {
      // 그때그때 읽는다 — DevTools 휴대폰 흉내를 켜고 끄면 바뀐다
      const textEntryFocused =
        isTextEntry(document.activeElement) &&
        window.matchMedia(COARSE_POINTER).matches;
      const viewportHeight = screenHeight();
      fullHeight = textEntryFocused
        ? Math.max(fullHeight, viewportHeight)
        : viewportHeight;
      root.toggleAttribute(
        'data-keyboard-open',
        isKeyboardOpen({ textEntryFocused, viewportHeight, fullHeight }),
      );
      root.style.setProperty(
        '--visual-viewport-top',
        `${viewport.offsetTop}px`,
      );
      root.style.setProperty(
        '--visual-viewport-height',
        `${viewport.height}px`,
      );
    };
    // 글 칸 사이를 옮겨 다닐 때 포커스가 잠깐 body 에 머문다 — 다음 칸에 닿은 뒤 재서 탭이 깜빡이지 않게
    const updateNextFrame = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };

    update();
    viewport.addEventListener('resize', update);
    // iOS 는 키보드가 열린 채 화면을 끌면 보이는 영역이 위아래로 움직인다(offsetTop)
    viewport.addEventListener('scroll', update);
    document.addEventListener('focusin', update);
    document.addEventListener('focusout', updateNextFrame);
    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
      document.removeEventListener('focusin', update);
      document.removeEventListener('focusout', updateNextFrame);
      root.removeAttribute('data-keyboard-open');
      root.style.removeProperty('--visual-viewport-top');
      root.style.removeProperty('--visual-viewport-height');
    };
  }, []);

  return null;
}
