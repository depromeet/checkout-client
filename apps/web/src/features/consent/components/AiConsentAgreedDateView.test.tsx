// 잡으려는 실패: 동의한 날이 한국 날짜로 안 나옴, 동의 기록이 없는데 "null" · 빈 날짜를 그림, 불러오기 실패가 안 보임
import type { ReactNode } from 'react';

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AiConsentAgreedDateView } from '@/features/consent/components/AiConsentAgreedDateView';
import { termsAgreementStatusSchema } from '@/features/member/api/get-terms-agreements.schema';

function aiTransfer(agreedAt: string | null) {
  return termsAgreementStatusSchema.parse({
    type: 'AI_TRANSFER',
    required: false,
    version: '1',
    agreed: true,
    agreedAt,
  });
}

function renderInMeta(view: ReactNode) {
  render(<p data-testid="meta">{view}</p>);
}

describe('AiConsentAgreedDateView', () => {
  it('외부 AI 전송 동의를 한 날을 한국 날짜로 보여 준다', () => {
    // 한국 시간으로는 12월 5일
    renderInMeta(
      <AiConsentAgreedDateView
        agreement={aiTransfer('2026-12-04T16:30:00Z')}
        errorMessage={null}
      />,
    );

    expect(screen.getByTestId('meta')).toHaveTextContent(
      '동의한 날 2026.12.05',
    );
  });

  it('동의 기록이 없으면 비워 둔다', () => {
    renderInMeta(
      <AiConsentAgreedDateView
        agreement={aiTransfer(null)}
        errorMessage={null}
      />,
    );

    expect(screen.getByTestId('meta')).toBeEmptyDOMElement();
  });

  it('불러오지 못하면 실패 문구를 띄운다', () => {
    renderInMeta(
      <AiConsentAgreedDateView
        agreement={undefined}
        errorMessage="연결 실패"
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('연결 실패');
  });
});
