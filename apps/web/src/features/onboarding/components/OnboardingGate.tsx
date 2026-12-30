'use client';

/**
 * 앱을 설치하고 처음 켠 사람에게 로그인 화면보다 먼저 온보딩을 보인다(PRD COMMON-08). 브라우저에서는 늘 로그인 화면이다.
 * - 끝까지 보거나 건너뛰어야 본 것으로 남긴다 — 보다가 앱을 끄면 다음에 1장부터 다시 본다.
 * - 앱에서 로그인한 적이 있으면 이미 본 것으로 남아 있어(`SaveGuideSheet`) 로그아웃 · 로그인 만료 뒤에는 보이지 않는다.
 * - 온보딩이 나오기 전에 로그인했다가 만료된 채 온 사람도 본 것으로 친다. 로그인 버튼을 누르면 남은 토큰이 지워져, 들어올 때 바로 남긴다.
 * - 공유 시트의 [CheckOut 열기]로 들어오면(`?from=share`, 셸이 붙인다) 앱을 켜 둔 동안 건너뛴다.
 * 2장부터는 창처럼 방문 기록에 칸을 쥐어(`useModalHistory`) Android 뒤로 가기가 앱을 닫지 않고 앞 장으로 간다.
 */
import { useSearchParams } from 'next/navigation';
import {
  type ReactNode,
  useEffect,
  useState,
  useSyncExternalStore,
} from 'react';

import { useModalHistory } from '@/components/dialog/useModalHistory';
import { OnboardingScreen } from '@/features/onboarding/components/OnboardingScreen';
import {
  finishOnboarding,
  hasExpiredLogin,
  shouldShowOnboarding,
  skipOnboardingForNow,
} from '@/features/onboarding/onboarding-record';
import { LOGIN_FROM_PARAM, LOGIN_FROM_SHARE } from '@/lib/routes';

// 저장소는 따로 구독하지 않는다 — 처음 그릴 때의 값으로 정하고, 끝내면 상태로 내린다
const subscribeNothing = () => () => undefined;

interface OnboardingGateProps {
  /** 앱 웹뷰의 요청인가 — 서버가 사용자 에이전트로 안다 */
  isApp: boolean;
  /** 로그인 화면 */
  children: ReactNode;
}

export function OnboardingGate({ isApp, children }: OnboardingGateProps) {
  const isFromShare =
    useSearchParams().get(LOGIN_FROM_PARAM) === LOGIN_FROM_SHARE;
  const [step, setStep] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  // 봤는지는 기기에만 있어 앱에서는 서버가 모른다(null) — 로그인 화면이 먼저 비치지 않게 비워 둔다
  const isNeeded = useSyncExternalStore<boolean | null>(
    subscribeNothing,
    () => isApp && !isFromShare && !hasExpiredLogin() && shouldShowOnboarding(),
    () => (isApp ? null : false),
  );
  const isOpen = isNeeded === true && !isFinished;

  useModalHistory(isOpen && step > 0, () => setStep((prev) => prev - 1));

  useEffect(() => {
    if (isApp && hasExpiredLogin()) finishOnboarding();
  }, [isApp]);

  useEffect(() => {
    if (isApp && isFromShare) skipOnboardingForNow();
  }, [isApp, isFromShare]);

  const handleFinish = () => {
    finishOnboarding();
    setIsFinished(true);
  };

  if (isNeeded === null) return <main className="min-h-dvh bg-white" />;
  if (!isOpen) return children;

  return (
    <OnboardingScreen
      step={step}
      onStepChange={setStep}
      onFinish={handleFinish}
    />
  );
}
