import { useLayoutEffect } from 'react';

/**
 * 안에서 스크롤하는 화면(채팅)이 보이는 동안 `<html data-fits-viewport>` 를 단다 — 키보드가 열리면 앱 칸이 키보드 위 보이는 영역에 붙는다(globals.css · #179).
 * cacheComponents 라 떠난 화면은 `<Activity>` 로 숨겨져 DOM 에 남는다(최근 3개). 표시를 화면 안 요소에 두고 `:has` 로 찾으면
 * 숨은 채팅까지 걸려 다른 화면이 고정된다 — 그래서 React 가 쥔 표시로 두고, 숨길 때 정리에서 뗀다(`next/dist/docs/01-app/02-guides/preserving-ui-state.md` "The `:has` selector").
 * 정리를 `useLayoutEffect` 에서 해 다음 화면이 그려지기 전에 뗀다.
 */
export function useFitsViewport() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute('data-fits-viewport', true);
    return () => root.removeAttribute('data-fits-viewport');
  }, []);
}
