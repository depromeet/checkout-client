// 잡으려는 실패: 동의 기록이 없을 때 "동의한 날 null" 같은 글을 보이는 것, 외부 AI 전송 줄이 아닌 날을 보이는 것
// 불러오기 실패는 경계(QueryBoundary 시험)가 본다
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AiConsentAgreedDate } from '@/features/consent/components/AiConsentAgreedDate';
import { termsAgreementsSchema } from '@/features/member/api/get-terms-agreements.schema';
import { memberQueries } from '@/features/member/member-queries';
import { makeQueryClient } from '@/lib/query/get-query-client';

function renderAgreedDate(agreedAt: string | null) {
  const queryClient = makeQueryClient();
  queryClient.setQueryData(
    memberQueries.termsAgreements().queryKey,
    termsAgreementsSchema.parse({
      agreements: [
        {
          type: 'SERVICE',
          required: true,
          version: '1',
          agreed: true,
          agreedAt: '2026-01-01T03:00:00Z',
        },
        {
          type: 'AI_TRANSFER',
          required: false,
          version: '1',
          agreed: true,
          agreedAt,
        },
      ],
    }),
  );
  const { container } = render(
    <QueryClientProvider client={queryClient}>
      <AiConsentAgreedDate />
    </QueryClientProvider>,
  );
  return container;
}

describe('AiConsentAgreedDate', () => {
  it('외부 AI 전송 동의의 동의한 날을 보여 준다', () => {
    renderAgreedDate('2026-12-12T03:00:00Z');

    expect(screen.getByText('동의한 날 2026.12.12')).toBeInTheDocument();
  });

  it('동의 기록이 없으면 아무것도 그리지 않는다', () => {
    const container = renderAgreedDate(null);

    expect(container).toBeEmptyDOMElement();
  });
});
