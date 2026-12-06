/**
 * 외부 AI 전송 동의 카드 — 시안 `COMMON-03 / 개인정보 및 데이터 관리 (동의함)` · `(철회함)` 의 첫 카드.
 * 동의한 날은 동의 상태(A-6)의 `agreedAt` — 철회해도 마지막으로 동의한 날을 보여 준다(시안 철회함).
 * 동의 기록이 없으면(`null`) 시안에 모양이 없어 그 줄을 뺀다. 보내는 정보(OQ-36) · 보내는 곳(COMMON-03 확정)은 시안 고정 글자.
 * ⚠️ 임시: 줄은 시안 `Settings/Info Row` 를 옮긴 것 — 공용 부품이 생기면 바꾼다.
 * 카드 흰 바탕 · 모서리 12 · 안쪽 16 · 사이 8(색은 시안에 변수 없음), 제목 묶음은 위아래 4 · 사이 4.
 * 줄 높이는 시안 52 — 뱃지는 디자인 시스템 `Badge` Large(높이 24)라 글자 줄(24)과 높이가 같다. 동의함은 Tonal · Primary, 철회함은 Tonal · Neutral. 긴 값은 오른쪽 정렬로 줄을 넘긴다(시안 보내는 곳 두 줄). 설명 `foreground/inactive/primary`, "전문 보기"는 `Foreground/Neutral/Tertiary` 밑줄.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';

import { ContentBadge } from '@/components/content-badge/ContentBadge';
import { formatDate } from '@/features/member/utils';
import { ROUTES } from '@/lib/routes';

export type ConsentStatus = 'agreed' | 'withdrawn';

interface ConsentCardProps {
  status: ConsentStatus;
  /** 마지막으로 동의한 시각(ISO). 동의 기록이 없으면 null */
  agreedAt: string | null;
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

export function ConsentCard({ status, agreedAt }: ConsentCardProps) {
  const rows = [
    {
      label: '동의 상태',
      value: <span className="flex">{STATUS_BADGE[status]}</span>,
    },
    ...(agreedAt === null
      ? []
      : [{ label: '동의한 날', value: formatDate(agreedAt) }]),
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
