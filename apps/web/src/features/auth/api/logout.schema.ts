import { z } from 'zod';

// `POST /api/v1/auth/logout` — 이 기기의 리프레시 토큰 지우기

/** 응답 — 204, 본문 없음. 모르는 토큰이어도 204 다 */
export const logoutSchema = z.null();
