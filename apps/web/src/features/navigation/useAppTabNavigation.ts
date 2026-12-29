import { usePathname, useRouter } from 'next/navigation';

import { readAppVersion } from '@checkout/shared';

import { type TabRoute, toTabMove } from '@/features/navigation/utils';
import { readVisitedPaths } from '@/lib/history';

/**
 * 앱 웹뷰에서만 탭 이동을 `toTabMove` 대로 바꾼다 — 하단 탭 링크의 `onNavigate` 에 건다.
 * 브라우저는 링크 그대로 둔다. 브라우저의 뒤로 가기는 지나온 화면을 차례로 돌아가는 것이 익숙하다.
 */
export function useAppTabNavigation() {
  const router = useRouter();
  const pathname = usePathname();

  return (target: TabRoute, event: { preventDefault: () => void }) => {
    if (readAppVersion(window.navigator.userAgent) === null) return;
    const move = toTabMove({ ...readVisitedPaths(), pathname, target });
    if (move.type === 'push') return;
    event.preventDefault();
    if (move.type === 'back') window.history.go(-move.steps);
    else router.replace(target);
  };
}
