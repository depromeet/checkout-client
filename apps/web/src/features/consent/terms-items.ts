import type { TermsType } from '@/features/member/api/terms-type.schema';
import { ROUTES } from '@/lib/routes';

/** 서버에 동의를 저장하는 약관의 항목 이름과 "보기"로 여는 문서 — 가입 동의와 다시 동의가 같이 쓴다(PRD COMMON-03) */
export const TERMS_ITEMS: Record<
  TermsType,
  { label: string; documentHref: string }
> = {
  SERVICE: { label: '[필수] 서비스 이용약관', documentHref: ROUTES.terms },
  PRIVACY: {
    label: '[필수] 개인정보 수집 · 이용',
    documentHref: ROUTES.privacyPolicy,
  },
  AI_TRANSFER: {
    label: '[필수] 외부 AI 전송 동의(처리위탁 · 국외 이전)',
    documentHref: ROUTES.aiConsent,
  },
};
