// 잡으려는 실패: 연타한 같은 요청을 다른 요청으로 보거나(두 번 보냄), 다른 요청을 같은 요청으로 봐서(안 보냄) 잘못 거른다.
// 한도를 다 쓴 응답을 남은 것으로 보거나(다른 카드 버튼이 켜진 채 남음, #268), 남은 응답을 다 쓴 것으로 본다.
import { describe, expect, it } from 'vitest';

import { isAlreadyPending, isLimitUsedUp } from '@/lib/query/utils';

describe('isAlreadyPending', () => {
  it('진행 중인 것이 없으면 보낸다', () => {
    expect(isAlreadyPending([], 7)).toBe(false);
  });

  it('같은 변수로 진행 중이면 보내지 않는다', () => {
    expect(isAlreadyPending([7], 7)).toBe(true);
    expect(isAlreadyPending([undefined], undefined)).toBe(true);
  });

  it('새로 만든 객체여도 내용이 같으면(키 순서가 달라도) 같은 요청이다', () => {
    expect(
      isAlreadyPending([{ url: 'https://example.com/a', memo: '' }], {
        memo: '',
        url: 'https://example.com/a',
      }),
    ).toBe(true);
  });

  it('다른 대상이면 진행 중인 것이 있어도 보낸다', () => {
    expect(isAlreadyPending([7], 8)).toBe(false);
    expect(
      isAlreadyPending([{ url: 'https://example.com/a', memo: '' }], {
        url: 'https://example.com/b',
        memo: '',
      }),
    ).toBe(false);
  });
});

describe('isLimitUsedUp', () => {
  const resetAt = '2026-12-12T15:00:00Z';

  it('쓴 횟수가 한도에 닿으면 다 썼다', () => {
    expect(isLimitUsedUp({ used: 5, limit: 5, resetAt })).toBe(true);
  });

  it('한도를 넘겨 받아도 다 썼다', () => {
    expect(isLimitUsedUp({ used: 6, limit: 5, resetAt })).toBe(true);
  });

  it('하나라도 남았으면 다 쓰지 않았다', () => {
    expect(isLimitUsedUp({ used: 4, limit: 5, resetAt })).toBe(false);
  });
});
