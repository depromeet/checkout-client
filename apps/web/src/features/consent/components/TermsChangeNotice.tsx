'use client';

/**
 * 약관 변경 공지 시트 — 시안 `COMMON-03 · 약관 변경 공지 · 애플 로그인 추가`(5847:13738). PRD COMMON-03(checkout-spec#87) · #405.
 * 가입 동의를 마친 회원에게 시행일 전날까지, 기기마다 한 번 띄운다. 어떻게 닫든 닫으면 다시 띄우지 않는다.
 * 하단 탭(`CurrentTabBottomNav`)처럼 루트 레이아웃에 두고 하단 탭이 있는 화면에서만 연다 — 바뀐 글을 열면 닫힌 것으로 치지 않고 시트가 내려가고, 돌아오면 다시 열려 다른 글도 읽을 수 있다.
 * 내 정보는 하단 탭과 같은 까닭으로 `useQuery` 로 읽는다(C-17 예외) — 받는 중 · 실패에는 띄우지 않는다.
 * 이유 문구는 시안의 "Apple 로그인 추가"에 이미지 담기 추가와 저장 한도 변경(checkout-spec#83)을 더했다. 시행일이 지나면 지운다.
 * ⚠️ 시안 색 중 토큰이 없는 #f7f7f9 · #191f28 · #ebebed 는 가장 가까운 `gray/0` · `gray/900` · `gray/100` 을 쓴다.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useSyncExternalStore } from 'react';

import { useQuery } from '@tanstack/react-query';

import { BottomSheet } from '@/components/bottom-sheet/BottomSheet';
import { Button } from '@/components/button/Button';
import { Cta } from '@/components/cta/Cta';
import { CaretRightIcon } from '@/components/icons/CaretRightIcon';
import {
  confirmTermsChange,
  isTermsChangeConfirmed,
} from '@/features/consent/terms-change-confirmation';
import { isBeforeEffectiveDate } from '@/features/consent/utils';
import { memberQueries } from '@/features/member/member-queries';
import { hasBottomNav } from '@/features/navigation/utils';
import { formatKoreaDate } from '@/lib/korea-date';
import { ROUTES } from '@/lib/routes';

const CHANGED_DOCUMENTS = [
  { label: '변경된 이용약관', href: ROUTES.termsUpcoming },
  { label: '변경된 개인정보 처리방침', href: ROUTES.privacyPolicyUpcoming },
];

// 저장소 · 시각은 따로 구독하지 않는다 — 화면을 옮기거나 닫아 다시 그릴 때 읽으면 된다
const subscribeNothing = () => () => undefined;

interface TermsChangeNoticeProps {
  /** 시행일(한국 시간 0시) */
  effectiveAt: string;
}

export function TermsChangeNotice({ effectiveAt }: TermsChangeNoticeProps) {
  const pathname = usePathname();
  const [isClosed, setIsClosed] = useState(false);
  const isUnread = useSyncExternalStore(
    subscribeNothing,
    () =>
      isBeforeEffectiveDate(effectiveAt, new Date()) &&
      !isTermsChangeConfirmed(effectiveAt),
    () => false,
  );
  const canOpen = isUnread && !isClosed && hasBottomNav(pathname);
  const { data } = useQuery({
    ...memberQueries.me(),
    enabled: canOpen,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const isMember = data !== undefined && !data.termsAgreementRequired;

  const handleOpenChange = (open: boolean) => {
    if (open) return;
    confirmTermsChange(effectiveAt);
    setIsClosed(true);
  };

  return (
    <BottomSheet
      open={canOpen && isMember}
      onOpenChange={handleOpenChange}
      handle
      aria-label="이용약관과 개인정보 처리방침이 변경돼요"
      footer={
        <Cta safeArea={false} className="rounded-b-24 pb-8">
          <Button onClick={() => handleOpenChange(false)}>확인했어요</Button>
        </Cta>
      }
    >
      {/* 공용 시트 콘텐츠 자리의 위 8 을 걷어 시안 머리(위아래 14)가 손잡이 바로 아래에 붙게 한다 */}
      <h2 className="-mt-8 py-14 typo-heading-2-bold text-gray-850">
        이용약관과 개인정보 처리방침이
        <br />
        변경돼요
      </h2>
      <p className="typo-body-2-reading-regular text-gray-500">
        Apple 로그인과 이미지 담기 추가, 저장 한도 변경에 따라 이용약관과
        개인정보 처리방침의 일부 내용이 변경돼요.
      </p>
      <dl className="mt-12 flex items-center justify-between rounded-10 bg-gray-0 px-16 py-12">
        <dt className="typo-label-1-normal-medium text-gray-500">시행일</dt>
        <dd className="typo-label-1-normal-bold text-gray-900">
          {formatKoreaDate(effectiveAt)}
        </dd>
      </dl>
      <ul className="mt-12 mb-12 divide-y divide-gray-100">
        {CHANGED_DOCUMENTS.map(({ label, href }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex items-center justify-between px-4 py-14 typo-body-2-normal-medium text-gray-900 focus-visible:outline-2 focus-visible:outline-gray-900"
            >
              {label}
              <CaretRightIcon className="size-dimension-16 shrink-0 text-gray-500" />
            </Link>
          </li>
        ))}
      </ul>
    </BottomSheet>
  );
}
