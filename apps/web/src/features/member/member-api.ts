import { TERMS_VERSIONS } from '@/features/consent/terms-versions';
import { agreeTermsSchema } from '@/features/member/api/agree-terms.schema';
import {
  type MyInfo,
  myInfoSchema,
} from '@/features/member/api/get-my-info.schema';
import {
  type TermsAgreements,
  termsAgreementsSchema,
} from '@/features/member/api/get-terms-agreements.schema';
import type { TermsType } from '@/features/member/api/terms-type.schema';
import {
  type WithdrawalReason,
  withdrawMemberSchema,
} from '@/features/member/api/withdraw-member.schema';
import { withdrawTermsSchema } from '@/features/member/api/withdraw-terms.schema';
import { api } from '@/lib/api/client';

// 회원이 부르는 서버 API — 주소를 정하고 부른 뒤 응답 스키마로 검사한 값을 돌려준다.
// 캐시 · 무효화는 쿼리 훅(member-queries.ts)이, 판단은 utils.ts 가 한다.

// 서버 「API 스펙 — 인증 · 계정 (초안)」 A-4 ~ A-8 (서버 `MemberController`)
export const MEMBER_API = {
  me: '/members/me',
  termsAgreements: '/members/me/terms-agreements',
  termsAgreement: (type: TermsType) => `/members/me/terms-agreements/${type}`,
} as const;

/** A-5 내 정보 — 닉네임 · 계정 정보 · 약관 동의가 남았는지 · 외부 AI 전송 동의 상태 */
export function getMyInfo(signal: AbortSignal): Promise<MyInfo> {
  return api.get(MEMBER_API.me, myInfoSchema, { signal });
}

/** A-6 약관 동의 상태 */
export function getTermsAgreements(
  signal: AbortSignal,
): Promise<TermsAgreements> {
  return api.get(MEMBER_API.termsAgreements, termsAgreementsSchema, {
    signal,
  });
}

/** A-4 약관 동의 — 동의한 약관마다 화면에 보여 준 글의 버전을 함께 보낸다. 응답 204(본문 없음) */
export function agreeTerms(termsTypes: readonly TermsType[]): Promise<null> {
  return api.post(MEMBER_API.termsAgreements, agreeTermsSchema, {
    body: {
      termsTypes,
      versions: Object.fromEntries(
        termsTypes.map((type) => [type, TERMS_VERSIONS[type]]),
      ),
    },
  });
}

/** A-7 외부 AI 전송 동의 철회 — 철회할 수 있는 약관은 이것뿐이다. 응답 204 */
export function withdrawAiTransfer(): Promise<null> {
  return api.delete(
    MEMBER_API.termsAgreement('AI_TRANSFER'),
    withdrawTermsSchema,
  );
}

/** A-8 회원 탈퇴 — 응답 204 */
export function withdrawMember(
  reasons: readonly WithdrawalReason[],
): Promise<null> {
  return api.delete(MEMBER_API.me, withdrawMemberSchema, { body: { reasons } });
}
