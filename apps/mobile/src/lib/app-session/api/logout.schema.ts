import { z } from 'zod';

// A-3 `POST /api/v1/auth/logout` — 이 리프레시 토큰의 로그인 묶음만 지우기 (토큰 없이 부른다)

/** 응답 — 204, 본문 없음. 모르는 토큰이어도 204 다 */
export const logoutSchema = z.null();
