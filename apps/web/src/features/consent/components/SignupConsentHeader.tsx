'use client';

/**
 * 가입 동의 상단(공용 `AppBar` Center) — 뒤로 가기는 확인 창 없이 로그인 화면으로 간다(PRD COMMON-03 12/4).
 * 필수 동의 전이면 가입이 끝나지 않은 것이라, 다음에 로그인하면 이 화면이 다시 뜬다(`MemberGate`).
 * 기록을 바꿔서, 로그인 화면에서 뒤로 가도 카카오 · 콜백으로 돌아가지 않는다.
 */
import { useRouter } from 'next/navigation';

import { AppBar } from '@/components/app-bar/AppBar';
import { IconButton } from '@/components/icon-button/IconButton';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';
import { ROUTES } from '@/lib/routes';

export function SignupConsentHeader() {
  const router = useRouter();

  return (
    <AppBar
      variant="center"
      leading={
        <IconButton
          variant="ghost"
          size="medium"
          icon={CaretLeftIcon}
          aria-label="뒤로 가기"
          onClick={() => router.replace(ROUTES.login)}
        />
      }
    >
      약관 동의
    </AppBar>
  );
}
