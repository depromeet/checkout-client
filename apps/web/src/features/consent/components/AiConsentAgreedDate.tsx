'use client';

/**
 * 외부 AI 전송 동의 전문 머리 문단 아래 "동의한 날" — 동의 상태(A-6)의 외부 AI 전송 줄 `agreedAt`(PRD COMMON-03).
 * 철회해도 마지막으로 동의한 날을 보여 준다(개인정보 및 데이터 관리 카드와 같다).
 * 동의 기록이 없으면(가입 동의 중에 연 경우 · 예전 계정) 시안에 모양이 없어 비워 둔다.
 * 불러오는 중 · 불러오기 실패는 부르는 쪽의 `QueryBoundary` 가 맡는다(C-63).
 */
import { useSuspenseQuery } from '@tanstack/react-query';

import { memberQueries } from '@/features/member/member-queries';
import { formatKoreaDate } from '@/lib/korea-date';

export function AiConsentAgreedDate() {
  const { data } = useSuspenseQuery(memberQueries.termsAgreements());
  const { agreedAt } = data.aiTransfer;

  return agreedAt !== null && `동의한 날 ${formatKoreaDate(agreedAt)}`;
}
