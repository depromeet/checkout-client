/**
 * 외부 AI 전송 동의 카드 — 시안 `COMMON-03 / 개인정보 및 데이터 관리 (동의함)`(2869:40944) · `(철회함)`(2869:41217) 의 첫 카드.
 * 동의한 날은 동의 상태(A-6)의 `agreedAt` — 철회해도 마지막으로 동의한 날을 보여 준다(시안 철회함).
 * 동의 기록이 없으면(`null`) 시안에 모양이 없어 그 줄을 뺀다. 보내는 정보 · 보내는 곳(COMMON-03 확정)은 시안 고정 글자.
 * ⚠️ 임시: 줄은 시안 `Settings/Info Row` 를 옮긴 것 — 공용 컴포넌트가 생기면 바꾼다.
 * 카드 `white` · 모서리 12 · 안쪽 16 · 사이 8, 제목 묶음은 위아래 4 · 사이 4 — 제목 `Body 1 Normal/Bold` `gray/800`, 설명 `Label 1 Reading/Regular` `gray/500`.
 * 줄은 위아래 14 · 높이 52, 이름 `gray/400` · 값 `gray/800`(`Body 1 Normal/Medium`). 긴 값은 오른쪽 정렬로 줄을 넘긴다(시안 보내는 곳 두 줄).
 * 뱃지는 `Badge` XLarge(높이 32) — 동의함 Tonal · Secondary, 철회함 Tonal · Neutral. 시안 줄 높이 52 에 맞추려고 뱃지 칸만 위아래 -4 로 글자 줄(24) 높이에 둔다.
 * "전문 보기"는 `gray/400` 밑줄 — 글자 스타일은 두 시안이 달라(동의함 `Label 1 Reading/Medium` · 철회함 `Label 1 Normal/Medium`) 동의함 쪽을 따랐다.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';

import { Badge } from '@/components/badge/Badge';
import { formatKoreaDate } from '@/lib/korea-date';
import { ROUTES } from '@/lib/routes';

export type ConsentStatus = 'agreed' | 'withdrawn';

interface ConsentCardProps {
  status: ConsentStatus;
  /** 마지막으로 동의한 시각(ISO). 동의 기록이 없으면 null */
  agreedAt: string | null;
}

const STATUS_BADGE: Record<ConsentStatus, ReactNode> = {
  agreed: (
    <Badge variant="tonal" color="secondary" size="xlarge">
      동의함
    </Badge>
  ),
  withdrawn: (
    <Badge variant="tonal" color="neutral" size="xlarge">
      철회함
    </Badge>
  ),
};

export function ConsentCard({ status, agreedAt }: ConsentCardProps) {
  const rows = [
    {
      label: '동의 상태',
      value: <span className="-my-4 flex">{STATUS_BADGE[status]}</span>,
    },
    ...(agreedAt === null
      ? []
      : [{ label: '동의한 날', value: formatKoreaDate(agreedAt) }]),
    { label: '보내는 정보', value: '링크 내용 · 담은 이미지 · 메모 · 질문' },
    { label: '보내는 곳', value: 'Anthropic(Claude) · Google(Gemini)' },
  ];

  return (
    <section className="flex flex-col gap-8 rounded-12 bg-white p-16">
      <div className="flex flex-col gap-4 py-4">
        <h2 className="typo-body-1-normal-bold text-gray-800">
          외부 AI 전송 동의
        </h2>
        <p className="typo-label-1-reading-regular text-gray-500">
          저장한 정보를 정리하고 답변을 만들 때 외부 AI 서비스로 정보를 보내요.
        </p>
      </div>
      <dl>
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-8 py-14 typo-body-1-normal-medium"
          >
            <dt className="shrink-0 text-gray-400">{row.label}</dt>
            <dd className="text-right text-gray-800">{row.value}</dd>
          </div>
        ))}
      </dl>
      <Link
        href={ROUTES.aiConsent}
        className="self-end typo-label-1-reading-medium text-gray-400 underline focus-visible:outline-2 focus-visible:outline-gray-900"
      >
        전문 보기
      </Link>
    </section>
  );
}
