// 앱과 같은 글꼴 · 토큰 CSS 를 싣는다 — `src/app/layout.tsx` 와 맞춘다
import type { Preview } from '@storybook/nextjs-vite';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';

import '@/app/globals.css';

const preview: Preview = {
  parameters: {
    layout: 'padded',
    // 시안은 393 폭 휴대폰 화면이다 — 툴바에서 고를 수 있게 둔다
    viewport: {
      options: {
        mobile: {
          name: '시안 휴대폰 (393)',
          styles: { width: '393px', height: '852px' },
        },
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="font-sans text-gray-900 antialiased">
        <Story />
      </div>
    ),
  ],
};

export default preview;
