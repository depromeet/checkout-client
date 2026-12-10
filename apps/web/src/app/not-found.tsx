import { Suspense } from 'react';

import { hasSessionCookieNow } from '@/features/auth/server/cookies';
import { NotFoundScreen } from '@/features/navigation/components/NotFoundScreen';

// 없는 주소와 `notFound()` 를 함께 받는다 — 루트 레이아웃이 하나라 `global-not-found` 는 쓰지 않는다(Next 문서 not-found.md).
// 로그인됨 표시(쿠키)는 요청마다 달라 Suspense 안에서 읽는다 — 읽는 동안은 하단 탭 없이 보인다
export default function NotFound() {
  return (
    <Suspense fallback={<NotFoundScreen showTabs={false} />}>
      <NotFoundForVisitor />
    </Suspense>
  );
}

async function NotFoundForVisitor() {
  return <NotFoundScreen showTabs={await hasSessionCookieNow()} />;
}
