import { kakaoSdkLoginResponseSchema } from '@/features/auth/api/kakao-sdk-login.schema';
import { toKakaoSdkLoginPath } from '@/features/auth/utils';

// 앱 웹뷰의 카카오톡 로그인 — 카카오 JS SDK 의 `Kakao.Auth.authorize()` 로 카카오톡을 먼저 연다(결정 기록 0024).
// SDK 가 카카오톡을 여는 주소(Android intent · iOS 유니버설 링크)는 셸이 OS 에 넘기고, 코드는 지금 콜백으로 돌아와 서버 로그인은 그대로다.

/**
 * 카카오 JS SDK — 카카오 CDN 의 고정 버전을 무결성 값과 함께 불러온다(카카오 공식 안내 방식, 패키지가 없다).
 * 무결성 값은 이 버전 파일을 받아 sha384 로 잰 값이다. 버전을 올리면 둘을 같이 바꾼다.
 */
const KAKAO_SDK_URL = 'https://t1.kakaocdn.net/kakao_js_sdk/2.7.6/kakao.min.js';
const KAKAO_SDK_INTEGRITY =
  'sha384-WAtVcQYcmTO/N+C1N+1m6Gp8qxh+3NlnP7X1U7qP6P5dQY/MsRBNTh+e1ahJrkEm';

/** 시작 값 받기 · SDK 불러오기가 멈추면 지금 방식(카카오 계정 화면)으로 넘어간다 — 재발급 요청과 같은 시간 */
const KAKAO_TALK_LOGIN_TIMEOUT_MS = 10_000;

/** 이 기능이 쓰는 SDK 부분만 — 카카오 문서의 `Kakao.init` · `Kakao.isInitialized` · `Kakao.Auth.authorize` */
interface KakaoSdk {
  init: (javascriptKey: string) => void;
  isInitialized: () => boolean;
  Auth: {
    authorize: (settings: { redirectUri: string; state: string }) => unknown;
  };
}

declare global {
  interface Window {
    /** SDK 를 불러오기 전에는 없다 */
    Kakao?: KakaoSdk;
  }
}

/**
 * 카카오톡 로그인을 시작한다. 시작하면 SDK 가 카카오톡을 열고(앱 밖으로 나감), 코드를 받으면 `onAuthorized` 를 부른 뒤 콜백으로 간다.
 * 콜백이 서버 로그인을 마칠 때까지 지금 화면이 남으므로, 부르는 쪽은 `onAuthorized` 에서 다음 화면과 같은 로딩으로 바꾼다.
 * 시작 값을 못 받거나 SDK 를 못 불러오면 던진다 — 부르는 쪽이 지금 방식으로 넘어간다.
 */
export async function startKakaoTalkLogin(
  next: string,
  onAuthorized: () => void,
): Promise<void> {
  const signal = AbortSignal.timeout(KAKAO_TALK_LOGIN_TIMEOUT_MS);
  const response = await fetch(toKakaoSdkLoginPath(next), {
    method: 'POST',
    signal,
  });
  if (!response.ok)
    throw new Error(`카카오톡 로그인 시작 실패: ${response.status}`);
  const { data } = kakaoSdkLoginResponseSchema.parse(await response.json());

  const kakao = await loadKakaoSdk(signal);
  if (!kakao.isInitialized()) kakao.init(data.javascriptKey);
  // 카카오톡 로그인이면 SDK 가 코드를 받은 순간 풀리는 약속을 돌려주고, 이어서 콜백으로 주소를 옮긴다.
  // 실패 · 시간 초과도 콜백에 error 를 붙여 보낸다(콜백이 로그인 화면 안내로 돌린다) — 그때는 알릴 것이 없다
  const result = kakao.Auth.authorize({
    redirectUri: data.redirectUri,
    state: data.state,
  });
  // 그 약속은 브라우저 Promise 가 아니라 SDK 에 묶인 es6-promise 라 `instanceof Promise` 로는 못 가린다(2.7.6 원문) — `then` 이 있는지로 본다
  if (typeof result === 'object' && result !== null && 'then' in result)
    Promise.resolve(result).then(onAuthorized, () => undefined);
}

function loadKakaoSdk(signal: AbortSignal): Promise<KakaoSdk> {
  const loaded = window.Kakao;
  if (loaded !== undefined) return Promise.resolve(loaded);
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = KAKAO_SDK_URL;
    script.integrity = KAKAO_SDK_INTEGRITY;
    script.crossOrigin = 'anonymous';
    script.addEventListener('load', () => {
      const kakao = window.Kakao;
      if (kakao === undefined) reject(new Error('카카오 SDK 가 없다'));
      else resolve(kakao);
    });
    script.addEventListener('error', () =>
      reject(new Error('카카오 SDK 를 불러오지 못했다')),
    );
    signal.addEventListener('abort', () => reject(signal.reason));
    document.head.append(script);
  });
}
