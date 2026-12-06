'use client';

/** 계정 정보 카드 — 내 정보(A-5)를 받아 `AccountInfoView` 로 그린다 */
import { useMyInfo } from '@/features/member/member-queries';
import { AccountInfoView } from '@/features/mypage/components/AccountInfoView';

export function AccountInfoCard() {
  const { data, error } = useMyInfo();

  return (
    <AccountInfoView
      info={data}
      errorMessage={error === null ? null : error.message}
    />
  );
}
