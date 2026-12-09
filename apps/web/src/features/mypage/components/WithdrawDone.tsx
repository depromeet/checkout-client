'use client';

/**
 * 회원 탈퇴 완료 — 시안 `COMMON-04 / 회원 탈퇴 완료`. 왼쪽 위 뒤로가기가 없고(시안은 제목만 있는 머리),
 * [처음으로]와 기기 뒤로가기는 로그인 화면으로 간다(PRD COMMON-04 12/4).
 */
import { useEffect } from 'react';

import { AppBar } from '@/components/app-bar/AppBar';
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
      {/* 시안은 제목만 있는 머리 — AppBar Center 에 뒤로 가기 버튼을 넣지 않는다 */}
      <AppBar variant="center">회원탈퇴</AppBar>
      <WithdrawResult variant="done" onGoHome={goToLogin} />
    </>
  );
}
