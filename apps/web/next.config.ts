import type { NextConfig } from 'next';

import { getApiUrlForRewrites } from './src/lib/env';
import { ROUTES } from './src/lib/routes';

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // 개발 중 왼쪽 아래 Next 개발 도구 버튼이 하단 탭을 가려 끈다. 빌드 · 런타임 오류 알림은 그대로 뜬다
  devIndicators: false,
  // 지운 가져오기 화면의 주소 — 이미 설치된 앱의 공유 시트가 정리 중인 저장물의 [보러가기]로 연다.
  // 그때 가야 하는 곳이 컬렉션 전체 목록이라(PRD 4-1 '이미 저장한 링크') 그리로 넘긴다. proxy 보다 먼저 돌아 로그인 확인은 넘어간 주소에서 한다
  async redirects() {
    return [
      {
        source: '/import',
        destination: ROUTES.collectionAll,
        permanent: false,
      },
    ];
  },
  // 브라우저는 서버 API 를 같은 출처의 /api/v1/* 로 부르고 Next 가 서버로 넘긴다 — 서버에 CORS 가 필요 없다
  async rewrites() {
    const apiUrl = getApiUrlForRewrites();
    if (apiUrl === null) return [];
    return [
      {
        source: '/api/v1/:path*',
        destination: `${apiUrl.replace(/\/$/, '')}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
