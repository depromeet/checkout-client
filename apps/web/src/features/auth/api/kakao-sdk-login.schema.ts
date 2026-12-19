import { z } from 'zod';

// `POST /auth/kakao/sdk-login` — 우리 Next 라우트(BFF)가 돌려주는 카카오톡 로그인 시작 값(결정 기록 0024)

/** 응답 — `app/auth/kakao/sdk-login/route.ts` 가 만든다 */
export const kakaoSdkLoginSchema = z.object({
  /** 카카오 JavaScript 키 — `Kakao.init()` 에 넣는다 */
  javascriptKey: z.string().min(1),
  /** 카카오가 코드를 돌려보낼 우리 콜백 주소 */
  redirectUri: z.url(),
  /** 콜백이 쿠키와 대조할 값 */
  state: z.string().min(1),
});

export type KakaoSdkLogin = z.infer<typeof kakaoSdkLoginSchema>;

export const kakaoSdkLoginResponseSchema = z.object({
  data: kakaoSdkLoginSchema,
});
