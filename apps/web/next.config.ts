import type { NextConfig } from 'next';

import { getApiUrlForRewrites } from './src/lib/env';

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // 개발 중 왼쪽 아래 Next 개발 도구 버튼이 하단 탭을 가려 끈다. 빌드 · 런타임 오류 알림은 그대로 뜬다
  devIndicators: false,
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
