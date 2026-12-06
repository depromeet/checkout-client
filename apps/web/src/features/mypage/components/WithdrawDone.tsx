'use client';

/**
 * 회원 탈퇴 완료 — 시안 `COMMON-04 / 회원 탈퇴 완료`. 왼쪽 위 뒤로가기가 없고(시안은 제목만 있는 머리),
 * [처음으로]와 기기 뒤로가기는 로그인 화면으로 간다(PRD COMMON-04 12/4).
 */
import { useEffect } from 'react';

import { WithdrawResult } from '@/features/mypage/components/WithdrawResult';
import { ROUTES } from '@/lib/routes';

// 탈퇴한 회원의 캐시 · 화면 상태가 남지 않게 페이지를 새로 연다. 기록을 바꿔 뒤로가기로 완료 화면에 돌아오지 않는다
function goToLogin() {
  window.location.replace(ROUTES.login);
}

export function WithdrawDone() {
  useEffect(() => {
    // 뒤로가기가 이 화면을 떠나지 않고 popstate 로 잡히게 지금 주소를 한 번 더 쌓는다
    window.history.pushState(null, '', window.location.href);
    window.addEventListener('popstate', goToLogin);
    return () => window.removeEventListener('popstate', goToLogin);
  }, []);

  return (
    <>
      {/* ⚠️ 임시: 공용 PageHeader 에 뒤로가기 없는 모양이 없어 같은 높이 · 글자로 제목만 둔다 — 생기면 그것으로 바꾼다 */}
      <header className="flex h-56 items-center justify-center px-8 text-gray-900">
        <h1 className="truncate typo-body-1-normal-bold">회원탈퇴</h1>
      </header>
      <WithdrawResult variant="done" onGoHome={goToLogin} />
    </>
  );
}
