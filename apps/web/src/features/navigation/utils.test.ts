// 잡으려는 실패: 탭 아래 화면(상세) · 탭이 아닌 화면 · 이름이 겹치는 다른 주소에서 하단 탭이 보이는 것
import { describe, expect, it } from 'vitest';

import { toActiveTab } from '@/features/navigation/utils';

describe('toActiveTab', () => {
  it.each(['/collection', '/chat', '/import'])(
    '탭 첫 화면(%s)이면 그 탭',
    (pathname) => {
      expect(toActiveTab(pathname)).toBe(pathname);
    },
  );

  it.each(['/collection/3', '/mypage', '/login', '/chatting', '/'])(
    '탭 첫 화면이 아니면(%s) null',
    (pathname) => {
      expect(toActiveTab(pathname)).toBeNull();
    },
  );
});
