import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    // tsconfig 의 paths(`@/*` → `src/*`)를 그대로 쓴다
    tsconfigPaths: true,
  },
  test: {
    projects: [
      {
        extends: true,
        plugins: [react()],
        test: {
          name: 'unit',
          environment: 'jsdom',
          setupFiles: ['./vitest.setup.ts'],
          // 단위·통합 테스트는 소스 옆에 둔다. e2e/ 는 Playwright 몫이라 넣지 않는다
          include: ['src/**/*.test.{ts,tsx}'],
        },
      },
      {
        // 스토리(`*.stories.tsx`)를 실제 Chromium 에서 그리고 play 함수를 돌린다 — jsdom 이 흉내만 내는 것(모달 · 포커스)을 본다
        extends: true,
        plugins: [
          storybookTest({ configDir: path.join(dirname, '.storybook') }),
        ],
        // 조회 캐시를 쓰는 지연 로드 스토리가 실행 중 브라우저를 다시 띄우지 않게 한다.
        optimizeDeps: { include: ['@tanstack/react-query'] },
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});
