/**
 * 외부 AI 전송 동의 카드 — 시안 `COMMON-03 / 개인정보 및 데이터 관리 (동의함)` · `(철회함)` 의 첫 카드.
 * 동의한 날은 지금 시안 자리 값 — 동의 조회 API 가 생기면 받은 값. 보내는 정보(OQ-36) · 보내는 곳(COMMON-03 확정)은 시안 고정 글자.
 * ⚠️ 임시: 줄은 시안 `Settings/Info Row` 를 옮긴 것 — 공용 부품이 생기면 바꾼다.
 * 카드 흰 바탕 · 모서리 12 · 안쪽 16 · 사이 8(색은 시안에 변수 없음), 제목 묶음은 위아래 4 · 사이 4.
 * 줄 높이는 시안 52 — 뱃지는 디자인 시스템 `Badge` Large(높이 24)라 글자 줄(24)과 높이가 같다. 동의함은 Tonal · Primary, 철회함은 Tonal · Neutral. 긴 값은 오른쪽 정렬로 줄을 넘긴다(시안 보내는 곳 두 줄). 설명 `foreground/inactive/primary`, "전문 보기"는 `Foreground/Neutral/Tertiary` 밑줄.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';

import { Badge } from '@/components/badge/Badge';
import { PLACEHOLDER_CONSENT } from '@/features/mypage/placeholders';
import { ROUTES } from '@/lib/routes';

export type ConsentStatus = 'agreed' | 'withdrawn';

interface ConsentCardProps {
  status: ConsentStatus;
}

const STATUS_BADGE: Record<ConsentStatus, ReactNode> = {
  agreed: (
    <Badge variant="tonal" color="primary" size="large">
      동의함
    </Badge>
  ),
  withdrawn: (
    <Badge variant="tonal" color="neutral" size="large">
      철회함
    </Badge>
  ),
};

export function ConsentCard({ status }: ConsentCardProps) {
  const rows = [
    {
      label: '동의 상태',
      value: <span className="flex">{STATUS_BADGE[status]}</span>,
    },
    { label: '동의한 날', value: PLACEHOLDER_CONSENT.agreedAt },
    { label: '보내는 정보', value: '링크 내용 · 메모 · 질문' },
    { label: '보내는 곳', value: 'Anthropic(Claude) · Google(Gemini)' },
  ];

  return (
    <section className="flex flex-col gap-8 rounded-12 bg-white p-16">
      <div className="flex flex-col gap-4 py-4">
        <h2 className="typo-body-1-normal-bold text-gray-900">
          외부 AI 전송 동의
        </h2>
        <p className="typo-label-1-reading-medium text-foreground-inactive-primary">
          저장한 정보를 정리하고 답변을 만들 때 외부 AI 서비스로 정보를 보내요.
        </p>
      </div>
      <dl>
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-8 py-14 typo-body-1-normal-medium"
          >
            <dt className="shrink-0 text-gray-700/61">{row.label}</dt>
            <dd className="text-right text-gray-900">{row.value}</dd>
          </div>
        ))}
      </dl>
      <Link
        href={ROUTES.aiConsent}
        className="self-end typo-label-1-normal-regular text-gray-700/61 underline focus-visible:outline-2 focus-visible:outline-gray-900"
      >
        전문 보기
      </Link>
    </section>
  );
}
