'use client';

/**
 * 로그인 화면 — 시안 Wireframe 78번(COMMON-01), 임시 시안을 따른다(12/1 결정).
 * 위쪽 그래픽은 디자인 파트가 준 진입 모션 최종안(`LoginIntro`), 아래쪽 실패 문구 · 카카오 버튼은 임시 시안 그대로다.
 * 로그인된 채로 오면 이 화면까지 오지 않는다 — proxy 가 그리기 전에 돌아갈 곳으로 보낸다(`toProxyRedirect`).
 */
import { useSearchParams } from 'next/navigation';

import { KakaoLoginButton } from '@/features/auth/components/KakaoLoginButton';
import { LoginIntro } from '@/features/auth/components/LoginIntro';
import {
  LOGIN_ERROR_MESSAGES,
  toLoginErrorCode,
  toKakaoLoginPath,
} from '@/features/auth/utils';
import { toSafeNextPath } from '@/lib/api/session-routes';

export function LoginPanel() {
  const searchParams = useSearchParams();
  const errorCode = toLoginErrorCode(searchParams.get('error'));
  const kakaoLoginPath = toKakaoLoginPath(
    toSafeNextPath(searchParams.get('next')),
  );

  return (
    <main className="flex min-h-dvh flex-col bg-white">
      <section className="flex flex-1 flex-col items-center justify-center">
        <LoginIntro />
      </section>

      <div className="flex flex-col gap-14 px-20 pt-12 pb-48">
        {errorCode !== null && (
          <p
            role="alert"
            className="text-center typo-body-2-normal-medium text-foreground-negative-primary"
          >
            {LOGIN_ERROR_MESSAGES[errorCode]}
          </p>
        )}
        <KakaoLoginButton href={kakaoLoginPath} />
      </div>
    </main>
  );
}
