// 잡으려는 실패: 저장물 상세에서 진입한 화면으로 돌아가지 못하거나 외부 주소로 이동한다.
import { describe, expect, it } from 'vitest';

import { collectionItemNavigation, ROUTES } from '@/lib/routes';

describe('collectionItemNavigation', () => {
  it('진입한 목록의 주소와 조회 기록 값을 반환한다', () => {
    expect(collectionItemNavigation('unconfirmed')).toEqual({
      backHref: ROUTES.collectionUnconfirmed,
      entryPath: 'COLLECTION',
    });
    expect(collectionItemNavigation('dashboard')).toEqual({
      backHref: ROUTES.collection,
      entryPath: 'DASHBOARD',
    });
  });

  it.each([
    { from: 'https://example.com' },
    { from: ['dashboard', 'all'] },
    { from: undefined },
  ])(
    '알 수 없거나 모호한 진입 값 대신 전체 목록으로 돌아간다 ($from)',
    ({ from }) => {
      expect(collectionItemNavigation(from)).toEqual({
        backHref: ROUTES.collectionAll,
        entryPath: 'COLLECTION',
      });
    },
  );
});
