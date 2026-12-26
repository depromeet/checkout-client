import { usePathname, useRouter } from 'next/navigation';

import { readAppVersion } from '@checkout/shared';

import { type TabRoute, toTabMove } from '@/features/navigation/utils';

/**
 * 앱 웹뷰에서만 탭 이동을 `toTabMove` 대로 바꾼다 — 하단 탭 링크의 `onNavigate` 에 건다.
 * 브라우저는 링크 그대로 둔다. 브라우저의 뒤로 가기는 지나온 화면을 차례로 돌아가는 것이 익숙하다.
 */
export function useAppTabNavigation() {
  const router = useRouter();
  const pathname = usePathname();

  return (target: TabRoute, event: { preventDefault: () => void }) => {
    if (readAppVersion(window.navigator.userAgent) === null) return;
    const move = toTabMove({ ...readHistory(), pathname, target });
    if (move.type === 'push') return;
    event.preventDefault();
    if (move.type === 'back') window.history.go(-move.steps);
    else router.replace(target);
  };
}

/** 같은 사이트의 방문 기록. `navigation` 이 없는 웹뷰(iOS 26.1 이하 등)는 알 수 없어 빈 기록으로 본다 */
function readHistory() {
  // DOM 타입은 navigation 을 늘 있다고 보지만 없는 웹뷰가 있다
  if (typeof window.navigation === 'undefined')
    return { history: [], currentIndex: 0 };
  const { currentEntry } = window.navigation;
  return {
    history: window.navigation
      .entries()
      .map(({ url }) => (url === null ? '' : new URL(url).pathname)),
    currentIndex: currentEntry === null ? 0 : currentEntry.index,
  };
}
