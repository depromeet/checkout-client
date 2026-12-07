'use client';

/**
 * 가입 동의 — 시안 `COMMON-03 / 가입 동의 (기본)` · `(모두 동의)`. 필수 넷을 다 켜야 [동의하고 시작하기]가 켜지고,
 * "모두 동의해요"는 넷을 한꺼번에 켜고 끈다(시안 노트). "보기"는 약관 셋을 연다.
 * [동의하고 시작하기]는 지금 아무 것도 하지 않는다 — 동의 저장(A-4 `POST /members/me/terms-agreements`)과 다음 화면은 API 작업에서 붙인다.
 * A-4 의 약관 종류에 외부 AI 전송 동의가 아직 없다(서버 명세 "가입할 때 받는 방식은 논의").
 * ⚠️ 임시 시안 값: 내용 칸 위 24 · 좌우 20 · 아래 16(버튼까지 이 칸 안), 머리와 체크 사이 32, "모두 동의해요" 줄 위 12 · 아래 16,
 * 구분선 아래 8, 항목 줄 위아래 10 · 설명은 줄 아래 2 · 왼쪽 32. 시안 체크(Tight)는 자체 위아래 여백이 없어 공용 `Checkbox` 의 위아래 14 를 0 으로 덮고,
 * 글자는 시안대로 항목 15px(`Body 2`) · "모두 동의해요" 16 Bold 로 감싼다. 머리 글 줄 높이 30 은 글자 토큰에 없어 `Heading 2`(28) 그대로.
 * "보기"는 밑줄 링크 부품이 없어 직접 그렸다.
 * "보기"는 이용약관 · 처리방침 · 외부 AI 전송 동의 전문으로 간다(PRD COMMON-03).
 * "만 14세 이상" 항목은 PRD 논의(시안 노트 "[결정 필요]") — 시안대로 두고, 빼기로 정해지면 `CONSENT_ITEMS` 에서 지운다.
 */
import Link from 'next/link';
import { useState } from 'react';

import { Button } from '@/components/button/Button';
import { Checkbox } from '@/components/checkbox/Checkbox';
import { Divider } from '@/components/divider/Divider';
import { ROUTES } from '@/lib/routes';

type ConsentKey = 'age' | 'terms' | 'privacy' | 'aiTransfer';

interface ConsentItem {
  key: ConsentKey;
  label: string;
  /** "보기"로 여는 문서 — 없으면 "보기"가 없다 */
  documentHref: string | null;
  description: string | null;
}

const CONSENT_ITEMS: ConsentItem[] = [
  {
    key: 'age',
    label: '[필수] 만 14세 이상이에요',
    documentHref: null,
    description: null,
  },
  {
    key: 'terms',
    label: '[필수] 서비스 이용약관',
    documentHref: ROUTES.terms,
    description: null,
  },
  {
    key: 'privacy',
    label: '[필수] 개인정보 수집 · 이용',
    documentHref: ROUTES.privacyPolicy,
    description: null,
  },
  {
    key: 'aiTransfer',
    label: '[필수] 외부 AI 전송 동의 (처리위탁 · 국외 이전)',
    documentHref: ROUTES.aiConsent,
    description:
      '담아둔 정보를 정리하고 챗봇 답변을 만들 때 외부 AI 서비스로 보내요.',
  },
];

export function SignupConsentForm() {
  const [agreed, setAgreed] = useState<ConsentKey[]>([]);
  const isAllAgreed = agreed.length === CONSENT_ITEMS.length;

  const handleToggleAll = (checked: boolean) => {
    setAgreed(checked ? CONSENT_ITEMS.map((item) => item.key) : []);
  };

  const handleToggleItem = (key: ConsentKey, checked: boolean) => {
    setAgreed((prev) =>
      checked ? [...prev, key] : prev.filter((item) => item !== key),
    );
  };

  return (
    <div className="flex flex-1 flex-col px-20 pt-24 pb-16">
      <div className="flex flex-1 flex-col gap-32">
        <div className="flex flex-col gap-8">
          <h2 className="typo-heading-2-bold whitespace-pre-line text-gray-900">
            {'서비스를 시작하려면\n아래 내용에 동의해 주세요'}
          </h2>
          <p className="typo-label-1-normal-regular text-gray-700/61">
            담아둘 정보를 어떻게 쓰는지 먼저 안내해요.
          </p>
        </div>
        <fieldset className="flex flex-col">
          <legend className="sr-only">약관 동의</legend>
          <Checkbox
            size="medium"
            checked={isAllAgreed}
            onChange={(event) => handleToggleAll(event.target.checked)}
            className="pt-12 pb-16"
          >
            <span className="typo-body-1-normal-bold">모두 동의해요</span>
          </Checkbox>
          <Divider variant="normal" className="mb-8" />
          {CONSENT_ITEMS.map((item) => (
            <div key={item.key} className="flex flex-col gap-2 py-10">
              <div className="flex items-center gap-8">
                <Checkbox
                  size="medium"
                  checked={agreed.includes(item.key)}
                  onChange={(event) =>
                    handleToggleItem(item.key, event.target.checked)
                  }
                  className="min-w-0 flex-1"
                >
                  {item.label}
                </Checkbox>
                {item.documentHref !== null && (
                  <Link
                    href={item.documentHref}
                    aria-label={`${item.label} 보기`}
                    className="shrink-0 typo-label-2-regular text-gray-700/61 underline focus-visible:outline-2 focus-visible:outline-gray-900"
                  >
                    보기
                  </Link>
                )}
              </div>
              {item.description !== null && (
                <p className="pl-32 typo-label-2-regular text-gray-700/61">
                  {item.description}
                </p>
              )}
            </div>
          ))}
        </fieldset>
      </div>
      <div className="pt-12">
        <Button
          variant="primary"
          size="large"
          disabled={!isAllAgreed}
          className="w-full"
        >
          동의하고 시작하기
        </Button>
      </div>
    </div>
  );
}
