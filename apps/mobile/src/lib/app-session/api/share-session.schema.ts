import { reissueSchema } from '@/lib/app-session/api/reissue.schema';

// A-9 `POST /api/v1/auth/share-session` — 웹 로그인의 리프레시 토큰으로 공유 시트가 쓸 새 로그인 묶음 받기 (액세스 토큰 없이 부른다)

/** 응답 — 재발급(A-2)과 같은 토큰 네 필드. 보낸 토큰은 폐기되지 않아 웹이 계속 쓴다 */
export const shareSessionSchema = reissueSchema;
