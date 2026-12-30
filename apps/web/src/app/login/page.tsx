import { headers } from 'next/headers';
import { Suspense } from 'react';

import { readAppVersion } from '@checkout/shared';

import { LoginPanel } from '@/features/auth/components/LoginPanel';
import { OnboardingGate } from '@/features/onboarding/components/OnboardingGate';
import { isAppleLoginOpenOnWeb } from '@/lib/env';

export default function LoginPage() {
  // 주소의 ?next · ?error 와 요청 머리말을 읽으므로 요청 때 그린다 — Suspense 밖은 미리 그려 둔다
  return (
    <Suspense>
      {headers().then((requestHeaders) => (
        <OnboardingGate
          isApp={
            readAppVersion(requestHeaders.get('user-agent') ?? '') !== null
          }
        >
          <LoginPanel isAppleLoginOpenOnWeb={isAppleLoginOpenOnWeb()} />
        </OnboardingGate>
      ))}
    </Suspense>
  );
}
