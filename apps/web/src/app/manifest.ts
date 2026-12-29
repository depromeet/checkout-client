import type { MetadataRoute } from 'next';

import { ROUTES } from '@/lib/routes';

// 홈 화면에 추가할 때 쓰는 이름 · 아이콘. 아이콘은 디자인 전달본(#107), 마스커블은 안드로이드가 모양대로 자르는 판
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'CheckOut',
    start_url: ROUTES.home,
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
