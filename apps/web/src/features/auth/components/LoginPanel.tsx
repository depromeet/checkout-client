'use client';

/**
 * 로그인 화면 — 시안 `5847:13589`(COMMON-01). 배치는 시안 Content 프레임대로 그래픽(309)과 버튼 묶음(146, 버튼 사이 10)을 가운데에 모은다(사이 64 · 좌우 20).
 * 가운데는 상태 표시줄을 뺀 콘텐츠 영역 기준이다(#244, 디자인 답변 12/11) — 휴대폰 브라우저도 앱 웹뷰(셸이 상태 표시줄 아래부터 둔다, 결정 기록 0019)도
 * 상태 표시줄 아래가 화면이라 화면 가운데가 곧 콘텐츠 영역 가운데다. 위 안전 영역을 여기서 비우지 않는다 — Android 웹뷰는 셸이 비운 뒤에도
 * `env(safe-area-inset-top)` 을 상태 표시줄 높이로 줘서 두 번 비워진다(12/16 실기기 측정: 크롬 · 사파리 · iPhone 웹뷰 0, Android 웹뷰 30).
 * 그래픽은 디자인 파트가 준 진입 모션 최종안(`LoginIntro`). 메인 카피는 그래픽에 든 그대로가 확정이다(12/20 확인).
 * 로그인된 채로 오면 이 화면까지 오지 않는다 — proxy 가 그리기 전에 돌아갈 곳으로 보낸다(`toProxyRedirect`).
 * 뒤로 가기로 돌아오면 proxy 를 거치지 않아, 로딩으로 덮고 로그인 여부를 다시 묻는다(`useLeaveLoginOnReturn`, #398).
 * 덮기만 하고 지우지 않는다 — 로그인하지 않고 돌아왔을 때 진입 모션이 처음부터 다시 돌지 않게.
 * 로그인 실패(`?error=`)는 공용 Toast Negative 로 3초 띄운다(#271). 가운데 묶음 밖에 떠 있게 그려 그래픽 · 버튼 자리가 오류 없을 때와 같다(#247).
 */
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';

import { LoadingStatus } from '@/components/loading-indicator/LoadingStatus';
import { Toast } from '@/components/toast/Toast';
import { AppleLoginButton } from '@/features/auth/components/AppleLoginButton';
import { KakaoLoginButton } from '@/features/auth/components/KakaoLoginButton';
import { LoginIntro } from '@/features/auth/components/LoginIntro';
import { useLeaveLoginOnReturn } from '@/features/auth/useLeaveLoginOnReturn';
import {
  canUseAppleLogin,
  isKakaoTalkLoginLoading,
  isKakaoTalkLoginOpening,
  type KakaoTalkLoginPhase,
  LOGIN_ERROR_MESSAGES,
  nextKakaoTalkLoginPhase,
  toLoginErrorCode,
  withoutLoginErrorPath,
} from '@/features/auth/utils';
import { toSafeNextPath } from '@/lib/api/session-routes';
import { subscribeAppMessages } from '@/lib/app-bridge';

/**
 * 카카오톡에서 돌아온 뒤 코드를 기다리는 시간 — 지나면 로그인 화면으로 되돌린다.
 * SDK 가 1초마다 결과를 묻는다(카카오 JS SDK 2.7.6 `Poller(1000, …)`) — 세 번 물을 동안 기다린다.
 * 카카오톡을 부른 뒤 앞으로 나오기를 기다리는 시간으로도 쓴다
 */
const KAKAO_TALK_WAIT_MS = 3_000;

/** 로그인 실패 토스트가 떠 있는 시간 — 가져오기 저장 실패 토스트와 같다 */
const LOGIN_ERROR_TOAST_MS = 3_000;

// 사용자 에이전트는 화면이 떠 있는 동안 바뀌지 않아 구독할 것이 없다
const subscribeNothing = () => () => undefined;
interface LoginPanelProps {
  /** 브라우저에서도 애플 로그인을 여나 — 운영은 약관 시행일까지 닫는다(#405) */
  isAppleLoginOpenOnWeb: boolean;
}

export function LoginPanel({ isAppleLoginOpenOnWeb }: LoginPanelProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  // 처음 들어온 주소의 오류만 띄운다 — 아래에서 주소의 error 를 지워도 떠 있는 토스트는 그대로 둔다
  const [errorCode, setErrorCode] = useState(() =>
    toLoginErrorCode(searchParams.get('error')),
  );
  const next = toSafeNextPath(searchParams.get('next'));
  const { isLoading: isLeaveLoading, leave } = useLeaveLoginOnReturn(next);
  // 카카오톡에서 돌아온 뒤 — 로그인 화면 대신 다음 화면(회원 입구 MemberGate)과 같은 로딩을 보인다(#329)
  const [kakaoTalkPhase, setKakaoTalkPhase] =
    useState<KakaoTalkLoginPhase>('idle');
  const isKakaoTalkFlowActive = kakaoTalkPhase !== 'idle';
  // 누른 뒤 카카오톡이 앞으로 나올 때까지도 덮는다 — 눌렀는데 반응이 없어 보이지 않게(#336)
  const isCovered = isLeaveLoading || isKakaoTalkLoginOpening(kakaoTalkPhase);
  const isAppleLoginVisible = useSyncExternalStore(
    subscribeNothing,
    () => canUseAppleLogin(window.navigator.userAgent, isAppleLoginOpenOnWeb),
    // 서버가 그릴 때는 브라우저로 본다 — 웹에서 버튼이 뒤늦게 나타나거나 사라지지 않는다
    () => isAppleLoginOpenOnWeb,
  );

  // 주소의 error 를 지워 새로고침 · 뒤로 가기에 다시 뜨지 않게 한다. 방문 기록을 쌓지 않게 바꿔 끼운다
  useEffect(() => {
    if (!searchParams.has('error')) return;
    router.replace(withoutLoginErrorPath(searchParams), { scroll: false });
  }, [router, searchParams]);

  // 뒤로 가기 캐시로 이 화면이 되살아나면 로딩이 남는다 — 로그인 화면으로 되돌린다
  useEffect(() => {
    const handleShow = (event: PageTransitionEvent) => {
      if (event.persisted)
        setKakaoTalkPhase((phase) => nextKakaoTalkLoginPhase(phase, 'restore'));
    };
    window.addEventListener('pageshow', handleShow);
    return () => window.removeEventListener('pageshow', handleShow);
  }, []);

  // 카카오톡에 갔다가 돌아온 순간은 셸이 알려 준다(APP_ACTIVE). 곧 SDK 가 코드를 받아 이동하면 Android 웹뷰가 더 그리지 않아 즉시 반영한다
  useEffect(() => {
    if (!isKakaoTalkFlowActive) return;
    return subscribeAppMessages((message) => {
      if (message.type !== 'APP_ACTIVE') return;
      flushSync(() =>
        setKakaoTalkPhase((phase) =>
          nextKakaoTalkLoginPhase(phase, 'appActive'),
        ),
      );
    });
  }, [isKakaoTalkFlowActive]);

  // 카카오톡이 안 나오거나, 돌아왔는데 코드가 안 오면(승인하지 않고 돌아옴) 로그인 화면으로 되돌린다 — 타이머라 효과에서(C-18)
  useEffect(() => {
    if (kakaoTalkPhase !== 'started' && kakaoTalkPhase !== 'returned') return;
    const id = window.setTimeout(
      () =>
        setKakaoTalkPhase((phase) => nextKakaoTalkLoginPhase(phase, 'timeout')),
      KAKAO_TALK_WAIT_MS,
    );
    return () => window.clearTimeout(id);
  }, [kakaoTalkPhase]);

  // 토스트 닫기는 타이머라 효과에서 한다(C-18)
  useEffect(() => {
    if (errorCode === null) return;
    const id = window.setTimeout(
      () => setErrorCode(null),
      LOGIN_ERROR_TOAST_MS,
    );
    return () => window.clearTimeout(id);
  }, [errorCode]);

  if (isKakaoTalkLoginLoading(kakaoTalkPhase))
    return (
      <main className="flex min-h-dvh flex-col bg-white">
        <LoadingStatus />
      </main>
    );

  return (
    <main className="flex min-h-dvh flex-col bg-white">
      <div
        className="flex flex-1 flex-col items-center justify-center gap-64"
        inert={isCovered}
      >
        <section className="flex w-full flex-col items-center">
          <LoginIntro />
        </section>

        <div className="flex w-full flex-col gap-10 px-20 pb-24">
          <KakaoLoginButton
            next={next}
            onLeave={leave}
            onPrepare={() =>
              setKakaoTalkPhase((phase) =>
                nextKakaoTalkLoginPhase(phase, 'press'),
              )
            }
            onStart={() =>
              setKakaoTalkPhase((phase) =>
                nextKakaoTalkLoginPhase(phase, 'start'),
              )
            }
            onStartFail={() =>
              setKakaoTalkPhase((phase) =>
                nextKakaoTalkLoginPhase(phase, 'fail'),
              )
            }
            onAuthorized={() =>
              setKakaoTalkPhase((phase) =>
                nextKakaoTalkLoginPhase(phase, 'authorized'),
              )
            }
          />
          {isAppleLoginVisible && (
            <AppleLoginButton next={next} onLeave={leave} />
          )}
        </div>
      </div>

      {isCovered && (
        <div className="fixed inset-0 z-20 flex flex-col bg-white">
          <LoadingStatus />
        </div>
      )}

      {/* 시안 Toast 공통 규칙(2981:22855) — 아래 고정 요소가 없으니 안전 영역 위 16(`bottom-16` + 안전 영역만큼 띄우는 여백).
          ⚠️ C-56 예외: 아래 안전 영역(env(safe-area-inset-bottom)) — 기기 값이라 토큰이 없다 */}
      {errorCode !== null && (
        <div className="fixed inset-x-0 bottom-16 z-10 mx-auto mb-[env(safe-area-inset-bottom)] max-w-md px-20">
          <Toast status="negative">
            <span className="whitespace-pre-line">
              {LOGIN_ERROR_MESSAGES[errorCode]}
            </span>
          </Toast>
        </div>
      )}
    </main>
  );
}
