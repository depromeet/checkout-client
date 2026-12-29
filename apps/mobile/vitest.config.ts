import { defineConfig } from 'vitest/config';

// 앱은 웹뷰를 감싸는 셸이라 화면 테스트는 하지 않는다.
// 브리지 메시지 처리 같은 셸 로직만 node 환경에서 테스트한다 (React Native 컴포넌트는 불러오지 않는다).
export default defineConfig({
  resolve: {
    // tsconfig 의 paths(`@/*` → `src/*`)를 그대로 쓴다 — 웹과 같다
    tsconfigPaths: true,
  },
  test: {
    environment: 'node',
    // app.config.test.ts — 빌드 설정이 만드는 번들 ID · App Group · 스킴
    include: ['src/**/*.test.ts', 'app.config.test.ts'],
    // expo-constants 흉내(app.config.ts 결과를 expoConfig 로)
    setupFiles: ['./vitest.setup.ts'],
    passWithNoTests: true,
  },
});
