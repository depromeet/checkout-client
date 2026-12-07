// 잡으려는 실패: 서버 A-6 응답(명세 예시)을 받지 못함, 외부 AI 전송 동의 줄이 빠진 응답을 그대로 화면에 넘김
import { describe, expect, it } from 'vitest';

import { termsAgreementsSchema } from '@/features/member/api/get-terms-agreements.schema';

// 기획 레포 be/api-auth.md A-6 응답 예시 그대로
const SPEC_EXAMPLE = {
  agreements: [
    {
      type: 'SERVICE',
      required: true,
      version: '1',
      agreed: true,
      agreedAt: '2026-12-12T03:00:00Z',
    },
    {
      type: 'PRIVACY',
      required: true,
      version: '1',
      agreed: true,
      agreedAt: '2026-12-12T03:00:00Z',
    },
    {
      type: 'AI_TRANSFER',
      required: false,
      version: '1',
      agreed: true,
      agreedAt: null,
    },
  ],
};

describe('termsAgreementsSchema', () => {
  it('명세 예시를 받고, 외부 AI 전송 동의 줄을 aiTransfer 로 꺼낸다', () => {
    const parsed = termsAgreementsSchema.parse(SPEC_EXAMPLE);

    expect(parsed.aiTransfer).toEqual({
      type: 'AI_TRANSFER',
      required: false,
      version: '1',
      agreed: true,
      agreedAt: null,
    });
  });

  it('외부 AI 전송 동의 줄이 없으면 계약 불일치로 실패한다', () => {
    const result = termsAgreementsSchema.safeParse({
      agreements: SPEC_EXAMPLE.agreements.filter(
        (agreement) => agreement.type !== 'AI_TRANSFER',
      ),
    });

    expect(result.success).toBe(false);
  });
});
