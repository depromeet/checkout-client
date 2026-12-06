'use client';

/**
 * 로그인 화면 — 시안 Wireframe 78번(COMMON-01), 임시 시안을 따른다(12/1 결정).
 * 메인카피 · 로고 자리는 시안 글자 · 빈칸 그대로 둔다(최종 카피 · 로고는 디자인이 전달하면 바꾼다).
 * 색 · 크기 중 시안 변수 값을 아직 받지 못한 것은 가까운 토큰으로 임시로 둔다 — 아래 `시안 값 받기 전` 주석.
 */
import { useSearchParams } from 'next/navigation';

import { Toast } from '@/components/toast/Toast';
import { KakaoLoginButton } from '@/features/auth/components/KakaoLoginButton';
import {
  LOGIN_ERROR_MESSAGES,
  LOGIN_NOTICE_MESSAGES,
  toLoginErrorCode,
  toKakaoLoginPath,
  toLoginNotice,
} from '@/features/auth/utils';
import { toSafeNextPath } from '@/lib/api/session-routes';

export function LoginPanel() {
  const searchParams = useSearchParams();
  const notice = toLoginNotice(searchParams.get('notice'));
  const errorCode = toLoginErrorCode(searchParams.get('error'));
  const kakaoLoginPath = toKakaoLoginPath(
    toSafeNextPath(searchParams.get('next')),
  );

  return (
    <main className="flex min-h-dvh flex-col bg-white">
      <section className="flex flex-1 flex-col items-center justify-center gap-32">
        {/* 로고 자리. 시안은 120px — 맞는 크기 토큰이 없어 시안 값 받기 전 가장 큰 간격 토큰(80)으로 둔다 */}
        <div aria-hidden className="size-80 rounded-24 bg-gray-0" />
        <h1 className="typo-title-3-bold text-gray-900">서비스 메인카피</h1>
      </section>

      <div className="flex flex-col gap-14 px-20 pt-12 pb-48">
        {notice !== null && (
          <Toast variant="positive">{LOGIN_NOTICE_MESSAGES[notice]}</Toast>
        )}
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
