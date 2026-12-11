'use client';

/**
 * 휴대폰 키보드가 열렸는지를 `<html data-keyboard-open>` 으로, 키보드 위 보이는 영역을 CSS 변수로 알린다(#179).
 * 하단 탭은 이 표시로 숨고(`AppBottomNav`), 앱 칸 · 창은 보이는 영역에 붙는다(globals.css).
 * 문서로 스크롤하던 화면은 붙는 동안 앱 칸 안에서 스크롤한다 — 열고 닫을 때 스크롤 위치를 문서 ↔ 앱 칸으로 옮겨 뒤 화면이 튀지 않게 한다(#220).
 * 판단은 `isKeyboardOpen` — 포커스만이 아니라 보이는 높이(`visualViewport`)가 실제로 줄었는지 본다. 닫힘도 포커스가 아니라 높이가 다시 커질 때다(#258).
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
    // 바로 전에 잰 보이는 높이 — 글 칸을 떠난 뒤 키보드가 내려가는지(높이가 커지는지) 본다
    let previousHeight = fullHeight;
    let frame = 0;

    const update = () => {
      // 그때그때 읽는다 — DevTools 휴대폰 흉내를 켜고 끄면 바뀐다
      const textEntryFocused =
        isTextEntry(document.activeElement) &&
        window.matchMedia(COARSE_POINTER).matches;
      const viewportHeight = screenHeight();
      const wasOpen = root.hasAttribute('data-keyboard-open');
      // 열린 동안(포커스가 버튼으로 옮겨가도)은 키보드 없던 높이를 지킨다 — 다시 재면 줄어든 높이가 기준이 되어 바로 닫힘으로 본다
      fullHeight =
        textEntryFocused || wasOpen
          ? Math.max(fullHeight, viewportHeight)
          : viewportHeight;
      // 붙일 자리를 먼저 알린다 — 표시가 먼저 붙으면 한 번은 옛 높이로 그려진다.
      // 열린 동안 iOS 가 입력칸을 보이려고 페이지를 끌어올리면 offsetTop 은 0.3~0.4초 늦게 따라온다 — 그동안 앱 칸이 끌어올린 만큼 위로 튀어,
      // 페이지 스크롤(scrollY)이 더 크면 그것을 쓴다(실기기 iOS 18.7 기록: scrollY 303 · offsetTop 0 → 0.4초 뒤 303). 둘이 같을 때는 결과가 같다
      const top = wasOpen
        ? Math.max(viewport.offsetTop, window.scrollY)
        : viewport.offsetTop;
      root.style.setProperty('--visual-viewport-top', `${top}px`);
      root.style.setProperty(
        '--visual-viewport-height',
        `${viewport.height}px`,
      );
      const open = isKeyboardOpen({
        textEntryFocused,
        wasOpen,
        viewportHeight,
        previousHeight,
        fullHeight,
      });
      previousHeight = viewportHeight;
      if (open === wasOpen) return;
      const shell = document.querySelector('[data-app-shell]');
      if (open) {
        // 앱 칸이 붙으면 문서 스크롤이 0 으로 돌아간다 — 보던 자리를 앱 칸 스크롤로 옮기고, 입력칸이 보이게 한다
        const scrolled = window.scrollY;
        root.toggleAttribute('data-keyboard-open', true);
        if (shell !== null) shell.scrollTop = scrolled;
        // 열림은 글 칸 포커스 중에만 온다. 공용 입력 칸이면 테두리 칸 · 글자 수 · 안내까지 보이게 칸 전체를 맞춘다
        const focused = document.activeElement;
        if (focused !== null)
          (focused.closest('[data-field]') ?? focused).scrollIntoView({
            block: 'nearest',
          });
      } else {
        // 앱 칸이 풀리면 칸 스크롤이 사라진다 — 보던 자리를 문서 스크롤로 되돌린다
        const scrolled = shell === null ? 0 : shell.scrollTop;
        root.toggleAttribute('data-keyboard-open', false);
        window.scrollTo(0, scrolled);
      }
    };
    // 글 칸 사이를 옮겨 다닐 때 포커스가 잠깐 body 에 머문다 — 다음 칸에 닿은 뒤 재서 탭이 깜빡이지 않게
    const updateNextFrame = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };

    // 열린 동안 페이지가 끌려 올라가는 순간(iOS)에 바로 맞춘다 — 보이는 영역 사건은 늦게 온다. 닫힌 동안은 문서 스크롤마다 돌지 않는다
    const handleWindowScroll = () => {
      if (root.hasAttribute('data-keyboard-open')) update();
    };

    update();
    viewport.addEventListener('resize', update);
    // iOS 는 키보드가 열린 채 화면을 끌면 보이는 영역이 위아래로 움직인다(offsetTop)
    viewport.addEventListener('scroll', update);
    window.addEventListener('scroll', handleWindowScroll, { passive: true });
    document.addEventListener('focusin', update);
    document.addEventListener('focusout', updateNextFrame);
    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
      window.removeEventListener('scroll', handleWindowScroll);
      document.removeEventListener('focusin', update);
      document.removeEventListener('focusout', updateNextFrame);
      root.removeAttribute('data-keyboard-open');
      root.style.removeProperty('--visual-viewport-top');
      root.style.removeProperty('--visual-viewport-height');
    };
  }, []);

  return null;
}
