'use client';

/**
 * 로그인 화면 — 시안 `3015:120202`(COMMON-01). 배치는 시안 Content 프레임대로 그래픽(309)과 버튼 묶음(80)을 가운데에 모은다(사이 64 · 좌우 20).
 * 가운데는 상태 표시줄을 뺀 콘텐츠 영역 기준이다(#244, 디자인 답변 12/11) — 상태 표시줄 밑까지 그리는 웹뷰(`viewportFit: 'cover'`)는
 * 위 안전 영역만큼 띄우고, 휴대폰 브라우저처럼 상태 표시줄 아래가 화면이면 안전 영역이 0 이라 화면 가운데가 곧 콘텐츠 영역 가운데다.
 * 그래픽은 디자인 파트가 준 진입 모션 최종안(`LoginIntro`). 메인카피는 PRD 에서 `논의` 라 그래픽에 든 그대로 둔다.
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
    // ⚠️ C-56 예외: 위 안전 영역(env(safe-area-inset-top)) — 시안의 상태 표시줄 52 자리를 기기 값으로 비운다(토큰이 아닌 기기 값)
    <main className="flex min-h-dvh flex-col bg-white pt-[env(safe-area-inset-top)]">
      <div className="flex flex-1 flex-col items-center justify-center gap-64">
        <section className="flex w-full flex-col items-center">
          <LoginIntro />
        </section>

        <div className="flex w-full flex-col gap-10 px-20 pb-24">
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
      </div>
    </main>
  );
}
