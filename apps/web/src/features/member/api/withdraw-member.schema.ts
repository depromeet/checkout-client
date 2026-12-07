import { z } from 'zod';

/** 탈퇴 사유 — 서버 `WithdrawalReason`(PRD COMMON-04). 하나 이상 고르고, 직접 입력하는 칸은 없다 */
export const WITHDRAWAL_REASONS = [
  'ITEMS_POORLY_ORGANIZED',
  'CHAT_HARD_TO_FIND',
  'ANSWER_INACCURATE',
  'USE_LESS_THAN_EXPECTED',
  'USING_OTHER_SERVICE',
  'OTHER',
] as const;

export type WithdrawalReason = (typeof WITHDRAWAL_REASONS)[number];

/**
 * A-8 `DELETE /api/v1/members/me` — 본문 `{ reasons }`, 응답 204(본문 없음).
 * 카카오 연결을 끊고 모든 기기의 리프레시 토큰을 지운다. 탈퇴한 뒤에는 남은 액세스 토큰도 401 이다.
 * 카카오 연결 끊기에 실패하면 아무것도 바뀌지 않고 500 `AUTH_OAUTH_UNAVAILABLE`(한도 초과는 `AUTH_OAUTH_RATE_LIMITED`) — 그대로 다시 요청할 수 있다.
 */
export const withdrawMemberSchema = z.null();
