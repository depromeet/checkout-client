'use client';

/**
 * 가입 동의 상단(공용 `AppBar` Center) — 뒤로 가기는 확인 창 없이 로그인 화면으로 간다(PRD COMMON-03 12/4).
 * 필수 동의 전이면 가입이 끝나지 않은 것이라, 이 기기의 로그인을 지운 뒤 간다 — 로그인됨 표시가 남으면
 * proxy 가 로그인 화면 대신 첫 화면 → 가입 동의로 되돌린다. 다음에 로그인하면 동의가 남아 이 화면이 다시 뜬다.
 * 로그인 지우기가 실패해도 로그인 화면으로 간다 — BFF 는 서버에 닿지 못해도 쿠키를 지운다.
 * 기록을 바꿔서, 로그인 화면에서 뒤로 가도 카카오 · 콜백으로 돌아가지 않는다.
 * iOS 앱의 밀어서 뒤로 가기는 로그인을 지우지 않고 나가서 막는다(`useBlockEdgeSwipe`).
 */
import { useRouter } from 'next/navigation';

import { AppBar } from '@/components/app-bar/AppBar';
import { IconButton } from '@/components/icon-button/IconButton';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';
import { clearSession } from '@/lib/api/session';
import { ROUTES } from '@/lib/routes';
import { useBlockEdgeSwipe } from '@/lib/useBlockEdgeSwipe';

export function SignupConsentHeader() {
  const router = useRouter();
  // 뒤로 가기 버튼과 아래 양식의 체크 상자가 막는 너비에 걸쳐 있다
  useBlockEdgeSwipe(true, { keepsControlTap: true });

  const handleBack = async () => {
    await clearSession().catch(() => undefined);
    router.replace(ROUTES.login);
  };

  return (
    <AppBar
      variant="center"
      leading={
        <IconButton
          variant="ghost"
          size="medium"
          icon={CaretLeftIcon}
          aria-label="뒤로 가기"
          onClick={handleBack}
        />
      }
    >
      약관 동의
    </AppBar>
  );
}
