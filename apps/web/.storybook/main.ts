// 공용 컴포넌트의 모양을 보는 Storybook(결정 기록 0010). 스토리는 컴포넌트 폴더 안 `*.stories.tsx` 에 둔다(0009)
import type { StorybookConfig } from '@storybook/nextjs-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.tsx'],
  staticDirs: ['./public'],
  // 스토리를 실제 브라우저에서 테스트로 돌린다 — `pnpm --filter @checkout/web test:stories`
  addons: ['@storybook/addon-vitest'],
  framework: '@storybook/nextjs-vite',
};

export default config;
