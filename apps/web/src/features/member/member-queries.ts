import {
  type QueryClient,
  queryOptions,
  useQueryClient,
} from '@tanstack/react-query';

import {
  agreeTerms,
  getMyInfo,
  getTermsAgreements,
  withdrawAiTransfer,
  withdrawMember,
} from '@/features/member/member-api';
import { clearSession } from '@/lib/api/session';
import { useSingleFlightMutation } from '@/lib/query/useSingleFlightMutation';

// 회원 조회 팩토리 · 뮤테이션 훅 — 서버 호출은 member-api.ts 에 있다.
// 여기는 쿼리 키, 다시 받을 때, 저장 뒤 무효화만 한다. 조회는 컴포넌트가 `useSuspenseQuery(memberQueries.me())` 로 바로 부른다(C-23 · C-26).

export const memberQueries = {
  all: ['member'] as const,
  /** A-5 내 정보 */
  me: () =>
    queryOptions({
      queryKey: [...memberQueries.all, 'me'],
      queryFn: ({ signal }) => getMyInfo(signal),
    }),
  /** A-6 약관 동의 상태 — 개인정보 및 데이터 관리의 동의 상태 · 동의한 날 */
  termsAgreements: () =>
    queryOptions({
      queryKey: [...memberQueries.all, 'terms-agreements'],
      queryFn: ({ signal }) => getTermsAgreements(signal),
    }),
};

/** 뮤테이션 키 — 진행 중인 같은 요청을 찾아 연타를 거른다(useSingleFlightMutation) */
const memberMutationKeys = {
  agreeTerms: [...memberQueries.all, 'agree-terms'] as const,
  withdrawAiTransfer: [...memberQueries.all, 'withdraw-ai-transfer'] as const,
  withdrawMember: [...memberQueries.all, 'withdraw'] as const,
};

// 동의 · 철회는 A-5(`termsAgreementRequired` · `aiTransferAgreed`)와 A-6 을 함께 바꾼다
function refetchMember(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: memberQueries.all });
}

/** A-4 약관 동의 — 가입 동의와, 외부 AI 전송 동의를 철회한 뒤 다시 동의할 때 */
export function useAgreeTerms() {
  const queryClient = useQueryClient();
  return useSingleFlightMutation({
    mutationKey: memberMutationKeys.agreeTerms,
    mutationFn: agreeTerms,
    onSuccess: () => refetchMember(queryClient),
  });
}

/** A-7 외부 AI 전송 동의 철회 */
export function useWithdrawAiTransfer() {
  const queryClient = useQueryClient();
  return useSingleFlightMutation({
    mutationKey: memberMutationKeys.withdrawAiTransfer,
    mutationFn: withdrawAiTransfer,
    onSuccess: () => refetchMember(queryClient),
  });
}

/**
 * A-8 회원 탈퇴 — 성공하면 이 브라우저의 로그인도 지운다(서버는 이미 모든 리프레시 토큰을 지웠다).
 * 회원 쿼리는 무효화하지 않는다 — 다시 부르면 401 이라 로그인 화면으로 끌려가 완료 화면을 못 본다.
 */
export function useWithdrawMember() {
  return useSingleFlightMutation({
    mutationKey: memberMutationKeys.withdrawMember,
    mutationFn: withdrawMember,
    // 쿠키 지우기가 실패해도 탈퇴는 끝났다 — 남은 쿠키는 서버에서 이미 죽어 다음 재발급이 401 로 끝나고 로그인 화면으로 간다
    onSuccess: () => clearSession().catch(() => undefined),
  });
}
