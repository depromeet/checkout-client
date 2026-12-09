import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// 날짜는 한국 시간으로 자른다(결정 기록 0017). 기기 시간대를 한국이 아닌 곳으로 두어,
// 기기 시간대로 자르는 코드가 한국 시간대인 팀원 기기에서도 시험에 걸리게 한다
process.env.TZ = 'America/Los_Angeles';

// 전역 함수(globals)를 켜지 않아서 Testing Library 가 테스트마다 화면을 자동으로 치우지 못한다 — 직접 치운다
afterEach(() => {
  cleanup();
});
