import { usePathname, useRouter } from 'next/navigation';

import { type TabRoute, toTabMove } from '@/features/navigation/utils';
import { readVisitedPaths } from '@/lib/history';
import { ROUTES } from '@/lib/routes';

/**
 * 안쪽 화면에서 정해진 탭으로 간다 — 한 칸 뒤가 아니라 그 탭이 목적지다(탈퇴 실패 [취소] → 마이페이지, PRD COMMON-04).
 * 그 탭이 방문 기록에 있으면 거기로 돌아가고, 없으면 바꿔 끼운다. 늘 새로 열면 그 탭에서 뒤로 갔을 때 같은 탭이 또 나온다(C-67).
 */
export function useGoToTab() {
  const router = useRouter();
  const pathname = usePathname();

  return (target: TabRoute | typeof ROUTES.mypage) => {
    const move = toTabMove({ ...readVisitedPaths(), pathname, target });
    if (move.type === 'back') window.history.go(-move.steps);
    else router.replace(target);
  };
}
