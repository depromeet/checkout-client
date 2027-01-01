'use client';

/**
 * 약관 다시 동의 — 약관 버전이 바뀌었을 때 이미 가입한 회원에게 띄운다. 시안 `COMMON-03 · 다시 동의 · 이미지 전송`(6050:28544), PRD COMMON-03.
 * 버전이 바뀐 약관만 항목으로 보이고, 다 켜야 [동의하고 계속하기]가 켜진다. 저장하면 가입 동의처럼 가려던 곳(`?next=`)으로 간다.
 * 안내 문구는 그때 바뀐 내용에 맞춰 쓴다 — 약관마다 `CHANGE_COPY` 에 두고, 다음에 버전을 올릴 때 바꾼다. 글이 없는 약관은 항목만 보인다.
 * [회원탈퇴]는 동의하지 않아도 갈 수 있게 회원 입구(`MemberGate`) 밖의 탈퇴 화면으로 간다.
 * 저장 실패 문구는 시안에 없어 가입 동의와 같은 자리에 띄운다.
 */
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/button/Button';
import { Cta } from '@/components/cta/Cta';
import { ConsentCheckItem } from '@/features/consent/components/ConsentCheckItem';
import { TERMS_ITEMS } from '@/features/consent/terms-items';
import type { TermsType } from '@/features/member/api/terms-type.schema';
import { useAgreeTerms } from '@/features/member/member-queries';
import { toSafeNextPath } from '@/lib/api/session-routes';
import { ROUTES } from '@/lib/routes';

interface ChangeCopy {
  /** 제목 아래 안내 — null 이면 없다 */
  summary: string | null;
  /** 항목 아래 안내 — null 이면 없다 */
  description: string | null;
}

const NO_COPY: ChangeCopy = { summary: null, description: null };

/** 이번 변경 — 외부 AI 로 보내는 정보에 이미지를 더한다 */
const CHANGE_COPY: Record<TermsType, ChangeCopy> = {
  SERVICE: NO_COPY,
  PRIVACY: NO_COPY,
  AI_TRANSFER: {
    summary: '외부 AI 서비스로 보내는 정보가 늘어났어요.',
    description:
      '담은 이미지와 인스타그램 게시물의 첫 이미지도 정리할 때 외부 AI 서비스로 보내요.',
  },
};

interface ReagreeFormProps {
  /** 버전이 바뀐 약관 — 하나 이상 */
  changedTypes: readonly TermsType[];
}

export function ReagreeForm({ changedTypes }: ReagreeFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const agreeTerms = useAgreeTerms();
  const [agreed, setAgreed] = useState<TermsType[]>([]);
  const isAllAgreed = changedTypes.every((type) => agreed.includes(type));
  // 저장된 뒤 옮겨 가는 사이에도 잠가 두 번 보내지 않는다
  const isSaving = agreeTerms.isPending || agreeTerms.isSuccess;

  const handleToggle = (type: TermsType, checked: boolean) => {
    setAgreed((prev) =>
      checked ? [...prev, type] : prev.filter((item) => item !== type),
    );
  };

  // 동의가 저장되면 이 화면으로 돌아오지 않게 기록을 바꿔 간다
  const handleContinue = () => {
    agreeTerms.mutate(changedTypes, {
      onSuccess: () => router.replace(toSafeNextPath(searchParams.get('next'))),
    });
  };

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex-1">
        <div className="flex flex-col gap-8 px-20 py-24">
          <h2 className="typo-heading-2-bold whitespace-pre-line text-gray-900">
            {'계속 이용하려면\n다시 동의가 필요해요'}
          </h2>
          {changedTypes.map((type) => {
            const { summary } = CHANGE_COPY[type];
            return summary === null ? null : (
              <p
                key={type}
                className="typo-label-1-reading-regular text-gray-500"
              >
                {summary}
              </p>
            );
          })}
        </div>
        <fieldset className="flex flex-col px-20">
          <legend className="sr-only">약관 동의</legend>
          {changedTypes.map((type) => (
            <ConsentCheckItem
              key={type}
              label={TERMS_ITEMS[type].label}
              documentHref={TERMS_ITEMS[type].documentHref}
              description={CHANGE_COPY[type].description}
              checked={agreed.includes(type)}
              onCheckedChange={(checked) => handleToggle(type, checked)}
            />
          ))}
        </fieldset>
      </div>
      {agreeTerms.error !== null && (
        <p
          role="alert"
          className="px-20 py-12 text-center typo-body-2-normal-medium text-foreground-negative-primary"
        >
          {agreeTerms.error.message}
        </p>
      )}
      <Link
        href={ROUTES.signupWithdraw}
        className="mb-8 self-center px-4 typo-label-1-reading-medium text-gray-400 underline focus-visible:outline-2 focus-visible:outline-gray-900"
      >
        회원탈퇴
      </Link>
      <Cta safeArea>
        <Button disabled={!isAllAgreed || isSaving} onClick={handleContinue}>
          동의하고 계속하기
        </Button>
      </Cta>
    </div>
  );
}
