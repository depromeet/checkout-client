import { useEffectEvent, useLayoutEffect } from 'react';

/**
 * 화면이 숨겨질 때 `close` 를 부른다 — 토스트처럼 "방금 한 일"을 알리는 것은 다른 화면에 갔다 돌아와 다시 뜨지 않게 한다.
 * cacheComponents 라 Next 는 화면을 옮길 때 이전 화면을 지우지 않고 `<Activity>` 로 숨긴다(최근 3개). 숨길 때 효과는 정리되지만
 * 상태는 남아, 돌아오면 내리기 타이머가 처음부터 다시 돌며 토스트가 다시 보인다(`next/dist/docs/01-app/02-guides/preserving-ui-state.md`).
 * 정리를 `useLayoutEffect` 에서 해 숨기기 전에 닫는다 — 돌아왔을 때 옛 토스트가 한 번 비치지 않게(같은 문서의 권장).
 * 토스트 상태를 쥔 쪽(처음엔 토스트가 없는 화면)에 건다 — 개발 모드 StrictMode 는 처음 그릴 때 효과를 한 번 정리했다 다시 돌려서,
 * 토스트 컴포넌트 자체에 걸면 뜨자마자 닫힌다.
 */
export function useCloseOnHide(close: () => void) {
  const onHide = useEffectEvent(close);
  useLayoutEffect(() => () => onHide(), []);
}
