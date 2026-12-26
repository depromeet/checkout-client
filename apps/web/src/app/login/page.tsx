import { Suspense } from 'react';

import { LoginPanel } from '@/features/auth/components/LoginPanel';
import { isAppleLoginOpenOnWeb } from '@/lib/env';

export default function LoginPage() {
  // 주소의 ?next · ?error 를 읽으므로 요청 때 그린다 — Suspense 밖은 미리 그려 둔다
  return (
    <Suspense>
      <LoginPanel isAppleLoginOpenOnWeb={isAppleLoginOpenOnWeb()} />
    </Suspense>
  );
}
