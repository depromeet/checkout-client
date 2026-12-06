import {
  type QueryClient,
  queryOptions,
  useMutation,
  useQuery,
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

// 회원 쿼리 · 뮤테이션 훅 — 서버 호출은 member-api.ts 에 있다.
// 여기는 쿼리 키, 다시 받을 때, 저장 뒤 무효화만 한다.

export const memberKeys = {
  all: ['member'] as const,
  me: () => ['member', 'me'] as const,
  termsAgreements: () => ['member', 'terms-agreements'] as const,
};

// 동의 · 철회는 A-5(`termsAgreementRequired` · `aiTransferAgreed`)와 A-6 을 함께 바꾼다
function refetchMember(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: memberKeys.all });
}

/** A-5 내 정보 */
export function myInfoQueryOptions() {
  return queryOptions({
    queryKey: memberKeys.me(),
    queryFn: ({ signal }) => getMyInfo(signal),
  });
}

export function useMyInfo() {
  return useQuery(myInfoQueryOptions());
}

/**
 * 화면 입구(`MemberGate`)가 쓰는 A-5. 창으로 돌아올 때 · 다시 연결될 때는 묻지 않는다 —
 * 탈퇴 완료 화면에서 다시 물으면 401 이라 로그인 화면으로 끌려간다.
 */
export function useMemberEntry() {
  return useQuery({
    ...myInfoQueryOptions(),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/** A-6 약관 동의 상태 — 개인정보 및 데이터 관리의 동의 상태 · 동의한 날 */
export function useTermsAgreements() {
  return useQuery({
    queryKey: memberKeys.termsAgreements(),
    queryFn: ({ signal }) => getTermsAgreements(signal),
  });
}

/** A-4 약관 동의 — 가입 동의와, 외부 AI 전송 동의를 철회한 뒤 다시 동의할 때 */
export function useAgreeTerms() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: agreeTerms,
    onSuccess: () => refetchMember(queryClient),
  });
}

/** A-7 외부 AI 전송 동의 철회 */
export function useWithdrawAiTransfer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: withdrawAiTransfer,
    onSuccess: () => refetchMember(queryClient),
  });
}

/**
 * A-8 회원 탈퇴 — 성공하면 이 브라우저의 로그인도 지운다(서버는 이미 모든 리프레시 토큰을 지웠다).
 * 회원 쿼리는 무효화하지 않는다 — 다시 부르면 401 이라 로그인 화면으로 끌려가 완료 화면을 못 본다.
 */
export function useWithdrawMember() {
  return useMutation({
    mutationFn: withdrawMember,
    // 쿠키 지우기가 실패해도 탈퇴는 끝났다 — 남은 쿠키는 서버에서 이미 죽어 다음 재발급이 401 로 끝나고 로그인 화면으로 간다
    onSuccess: () => clearSession().catch(() => undefined),
  });
}
