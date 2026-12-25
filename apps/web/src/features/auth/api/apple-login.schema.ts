import { kakaoLoginSchema } from '@/features/auth/api/kakao-login.schema';

// `POST /api/v1/auth/apple/login` — 애플 인가 코드로 로그인
// 응답은 카카오 로그인과 같은 모양이다 — 서버 `AuthDtos.kt` 의 `LoginResponse`
export const appleLoginSchema = kakaoLoginSchema;
