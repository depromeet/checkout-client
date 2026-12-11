'use client';

/**
 * 로그인 화면 — 시안 `3015:120202`(COMMON-01). 배치는 시안 Content 프레임대로 그래픽(309)과 버튼 묶음(80)을 가운데에 모은다(사이 64 · 좌우 20).
 * 가운데는 상태 표시줄을 뺀 콘텐츠 영역 기준이다(#244, 디자인 답변 12/11) — 상태 표시줄 밑까지 그리는 웹뷰(`viewportFit: 'cover'`)는
 * 위 안전 영역만큼 띄우고, 휴대폰 브라우저처럼 상태 표시줄 아래가 화면이면 안전 영역이 0 이라 화면 가운데가 곧 콘텐츠 영역 가운데다.
 * 그래픽은 디자인 파트가 준 진입 모션 최종안(`LoginIntro`). 메인카피는 PRD 에서 `논의` 라 그래픽에 든 그대로 둔다.
 * 로그인된 채로 오면 이 화면까지 오지 않는다 — proxy 가 그리기 전에 돌아갈 곳으로 보낸다(`toProxyRedirect`).
 * 로그인 실패(`?error=`)는 공용 Toast Negative 로 3초 띄운다(#271). 가운데 묶음 밖에 떠 있게 그려 그래픽 · 버튼 자리가 오류 없을 때와 같다(#247).
 */
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { WarningCircleIcon } from '@/components/icons/WarningCircleIcon';
import { Toast } from '@/components/toast/Toast';
import { KakaoLoginButton } from '@/features/auth/components/KakaoLoginButton';
import { LoginIntro } from '@/features/auth/components/LoginIntro';
import {
  LOGIN_ERROR_MESSAGES,
  toLoginErrorCode,
  toKakaoLoginPath,
  withoutLoginErrorPath,
} from '@/features/auth/utils';
import { toSafeNextPath } from '@/lib/api/session-routes';

/** 로그인 실패 토스트가 떠 있는 시간 — 가져오기 저장 실패 토스트와 같다 */
const LOGIN_ERROR_TOAST_MS = 3_000;

export function LoginPanel() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // 처음 들어온 주소의 오류만 띄운다 — 아래에서 주소의 error 를 지워도 떠 있는 토스트는 그대로 둔다
  const [errorCode, setErrorCode] = useState(() =>
    toLoginErrorCode(searchParams.get('error')),
  );
  const kakaoLoginPath = toKakaoLoginPath(
    toSafeNextPath(searchParams.get('next')),
  );

  // 주소의 error 를 지워 새로고침 · 뒤로 가기에 다시 뜨지 않게 한다. 방문 기록을 쌓지 않게 바꿔 끼운다
  useEffect(() => {
    if (!searchParams.has('error')) return;
    router.replace(withoutLoginErrorPath(searchParams), { scroll: false });
  }, [router, searchParams]);

  // 토스트 닫기는 타이머라 효과에서 한다(C-18)
  useEffect(() => {
    if (errorCode === null) return;
    const id = window.setTimeout(
      () => setErrorCode(null),
      LOGIN_ERROR_TOAST_MS,
    );
    return () => window.clearTimeout(id);
  }, [errorCode]);

  return (
    // ⚠️ C-56 예외: 위 안전 영역(env(safe-area-inset-top)) — 시안의 상태 표시줄 52 자리를 기기 값으로 비운다(토큰이 아닌 기기 값)
    <main className="flex min-h-dvh flex-col bg-white pt-[env(safe-area-inset-top)]">
      <div className="flex flex-1 flex-col items-center justify-center gap-64">
        <section className="flex w-full flex-col items-center">
          <LoginIntro />
        </section>

        <div className="flex w-full flex-col px-20 pb-24">
          <KakaoLoginButton href={kakaoLoginPath} />
        </div>
      </div>

      {/* 시안 Toast 공통 규칙(2981:22855) — 아래 고정 요소가 없으니 안전 영역 위 16(`bottom-16` + 안전 영역만큼 띄우는 여백).
          ⚠️ C-56 예외: 아래 안전 영역(env(safe-area-inset-bottom)) — 기기 값이라 토큰이 없다 */}
      {errorCode !== null && (
        <div className="fixed inset-x-0 bottom-16 z-10 mx-auto mb-[env(safe-area-inset-bottom)] max-w-md px-20">
          <Toast status="negative" icon={WarningCircleIcon}>
            {LOGIN_ERROR_MESSAGES[errorCode]}
          </Toast>
        </div>
      )}
    </main>
  );
}
