'use client';

/**
 * 마이페이지 프로필 — 시안 `COMMON-04 / 마이페이지` 의 `Profile`(위아래 8 · 좌우 20 · 사이 12 · 가운데 정렬).
 * 사진(56 · 모서리 20) · 이름(`Headline 1`). 이름은 내 정보(A-5)의 카카오 닉네임.
 * 사진에 무엇을 보여 줄지는 PRD 논의 — 정해질 때까지 회색 자리.
 * 불러오는 동안은 이름 자리를 비워 두고(시안에 로딩 모양이 없다), 실패하면 이름 자리에 실패 문구를 띄운다.
 * ⚠️ 임시: 사진 자리 바탕은 시안에 색이 없어(이미지 채움) `gray-100` 으로 둔다.
 */
import type { ReactNode } from 'react';

import { useMyInfo } from '@/features/member/member-queries';

export function MypageProfile() {
  const { data, isPending, isError, error } = useMyInfo();

  if (isPending) return <ProfileFrame busy>{null}</ProfileFrame>;
  if (isError)
    return (
      <ProfileFrame busy={false}>
        <p
          role="alert"
          className="typo-body-2-normal-medium text-foreground-negative-primary"
        >
          {error.message}
        </p>
      </ProfileFrame>
    );

  return (
    <ProfileFrame busy={false}>
      <p className="typo-headline-1-bold text-gray-900">{data.nickname}님</p>
    </ProfileFrame>
  );
}

interface ProfileFrameProps {
  /** 불러오는 중이면 참 — 이름 자리는 비어 있다 */
  busy: boolean;
  children: ReactNode;
}

function ProfileFrame({ busy, children }: ProfileFrameProps) {
  return (
    <div
      aria-busy={busy}
      className="flex flex-col items-center gap-12 px-20 py-8"
    >
      <div
        aria-hidden="true"
        className="size-dimension-56 rounded-20 bg-gray-100"
      />
      {children}
    </div>
  );
}
