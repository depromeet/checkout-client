import { useRouter } from 'next/navigation';

import { readVisitedPaths } from '@/lib/history';
import { ROUTES } from '@/lib/routes';

/** 컬렉션 첫 화면으로 나간다 — 바로 앞이 컬렉션이면 돌아가고, 아니면(앱이 공유받은 파일로 들어옴 등) 바꿔 끼운다 */
export function useLeaveImport() {
  const router = useRouter();

  return () => {
    const { history, currentIndex } = readVisitedPaths();
    if (currentIndex > 0 && history[currentIndex - 1] === ROUTES.collection)
      router.back();
    else router.replace(ROUTES.collection);
  };
}
