// apps/mobile — Expo 공식 설정 + 팀 규칙 + Prettier.
// https://docs.expo.dev/guides/using-eslint/

import { defineConfig, globalIgnores } from 'eslint/config';
import expoConfig from 'eslint-config-expo/flat.js';
import prettier from 'eslint-config-prettier/flat';

import { teamRules } from './base.mjs';

export default defineConfig([
  ...expoConfig,
  ...teamRules,
  {
    // 앱도 같은 폴더(./)까지 @/ 로 가져온다 (C-09). 진입 파일(index.ts · App.tsx)은 src 밖이라 그대로 둔다
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['./*', '../*'],
              message: '상대 경로 대신 @/ 로 가져와 주세요 (C-09).',
            },
          ],
        },
      ],
    },
  },
  // Prettier 와 겹치는 서식 규칙을 끈다 — 반드시 마지막
  prettier,
  globalIgnores(['.expo/**', 'dist/**', 'ios/**', 'android/**']),
]);
