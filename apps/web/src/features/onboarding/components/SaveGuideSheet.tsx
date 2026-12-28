'use client';

/**
 * 저장 방법 안내 시트 — 시안 `HOME-01 · 첫 진입 · 저장 방법 바텀시트`(6129:13092). PRD COMMON-09.
 * 앱에서 로그인한 뒤 첫 화면(컬렉션 · 채팅)에서 기기마다 한 번 띄운다. 어떻게 닫든 닫으면 다시 띄우지 않는다.
 * 약관 변경 공지(`TermsChangeNotice`)가 떠야 하는 동안은 기다렸다가, 그것을 닫으면 이어서 띄운다 — 두 시트가 겹치지 않게.
 * 내 정보는 공지와 같은 까닭으로 `useQuery` 로 읽는다(C-17 예외) — 받는 중 · 실패에는 띄우지 않는다.
 * 로그인해야 보는 화면에 닿은 앱에는 온보딩을 본 것으로도 남긴다 — 로그아웃 · 만료 뒤 로그인 화면에서 뜨지 않게(COMMON-08).
 * ⚠️ 시안 색 중 토큰이 없는 #f6f6f7 · #17171a · #b2b2b8 은 가장 가까운 `gray/0` · `gray/900` · `gray/300` 을 쓴다.
 */
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore } from 'react';

import { useQuery } from '@tanstack/react-query';

import { BottomSheet } from '@/components/bottom-sheet/BottomSheet';
import { Button } from '@/components/button/Button';
import { Cta } from '@/components/cta/Cta';
import { ArrowUpIcon } from '@/components/icons/ArrowUpIcon';
import { CaretRightIcon } from '@/components/icons/CaretRightIcon';
import {
  isTermsChangeConfirmed,
  subscribeTermsChangeConfirmation,
} from '@/features/consent/terms-change-confirmation';
import { isBeforeEffectiveDate } from '@/features/consent/utils';
import { memberQueries } from '@/features/member/member-queries';
import { hasBottomNav } from '@/features/navigation/utils';
import {
  finishOnboarding,
  finishSaveGuide,
  isSaveGuideDone,
} from '@/features/onboarding/onboarding-record';
import { canSaveByShare } from '@/features/onboarding/utils';
import { ROUTES } from '@/lib/routes';

/** 안내를 띄우는 화면 — 로그인한 뒤의 첫 화면은 저장물이 있으면 채팅, 없으면 컬렉션이다(COMMON-06) */
const FIRST_SCREENS: string[] = [ROUTES.chat, ROUTES.collection];

const TITLE = '링크는 공유하기로 담아요';

const STEP_CLASS =
  'flex flex-1 flex-col items-center gap-8 rounded-12 bg-gray-0 py-20';

interface SaveGuideSheetProps {
  /** 약관 변경 시행일 — 공지가 없으면 null */
  termsEffectiveAt: string | null;
}

export function SaveGuideSheet({ termsEffectiveAt }: SaveGuideSheetProps) {
  const pathname = usePathname();
  const [isClosed, setIsClosed] = useState(false);
  const isWaiting = useSyncExternalStore(
    subscribeTermsChangeConfirmation,
    () =>
      canSaveByShare(window.navigator.userAgent) &&
      !isSaveGuideDone() &&
      !(
        termsEffectiveAt !== null &&
        isBeforeEffectiveDate(termsEffectiveAt, new Date()) &&
        !isTermsChangeConfirmed(termsEffectiveAt)
      ),
    () => false,
  );
  const canOpen = isWaiting && !isClosed && FIRST_SCREENS.includes(pathname);
  const { data } = useQuery({
    ...memberQueries.me(),
    enabled: canOpen,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const isMember = data !== undefined && !data.termsAgreementRequired;

  // 저장소는 브라우저 쪽 상태라 효과에서 맞춘다(C-18). 이 화면들은 로그인 전이면 proxy 가 로그인 화면으로 보내 닿지 않는다
  const isMemberScreen = hasBottomNav(pathname);
  useEffect(() => {
    if (isMemberScreen) finishOnboarding();
  }, [isMemberScreen]);

  const handleOpenChange = (open: boolean) => {
    if (open) return;
    finishSaveGuide();
    setIsClosed(true);
  };

  return (
    <BottomSheet
      open={canOpen && isMember}
      onOpenChange={handleOpenChange}
      handle
      closeOnBackdropClick
      aria-label={TITLE}
      footer={
        <Cta safeArea={false} className="rounded-b-24 pb-8">
          <Button onClick={() => handleOpenChange(false)}>확인</Button>
        </Cta>
      }
    >
      {/* 공용 시트 콘텐츠 자리의 위 8 을 걷어 시안 머리(위아래 14)가 손잡이 바로 아래에 붙게 한다 */}
      <div className="-mt-8 flex flex-col gap-8 py-14">
        <h2 className="typo-heading-2-bold text-gray-850">{TITLE}</h2>
        <p className="typo-body-2-normal-regular text-gray-500">
          저장하고 싶은 화면에서 공유하기를 누르고
          <br />
          목록에서 CheckOut을 골라 주세요.
        </p>
      </div>
      <ol className="flex items-center gap-8 pb-12">
        <li className={STEP_CLASS}>
          <span className="flex size-dimension-48 items-center justify-center rounded-10 bg-white">
            <ArrowUpIcon className="size-dimension-24 text-gray-900" />
          </span>
          <span className="typo-label-1-normal-bold text-gray-900">
            공유하기
          </span>
          <span className="typo-caption-1-regular text-gray-500">
            저장할 화면에서
          </span>
        </li>
        <li aria-hidden="true">
          <CaretRightIcon className="size-dimension-16 text-gray-300" />
        </li>
        <li className={STEP_CLASS}>
          <Image
            src="/icons/icon-192.png"
            alt=""
            width={48}
            height={48}
            className="rounded-10"
          />
          <span className="typo-label-1-normal-bold text-gray-900">
            CheckOut 선택
          </span>
          <span className="typo-caption-1-regular text-gray-500">
            공유 목록에서
          </span>
        </li>
      </ol>
    </BottomSheet>
  );
}
