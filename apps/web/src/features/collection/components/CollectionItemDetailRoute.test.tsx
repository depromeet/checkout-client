// 잡으려는 실패: 주소를 브라우저에서 읽게 바꾸며(#180) 잘못된 저장물 번호를 404 로 보내지 않거나, 진입 화면(`from`)을 놓쳐 엉뚱한 곳으로 돌아가는 것
import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CollectionItemDetailRoute } from '@/features/collection/components/CollectionItemDetailRoute';
import { ROUTES } from '@/lib/routes';

const route = vi.hoisted(() => ({
  itemId: '7',
  search: new URLSearchParams(),
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));
vi.mock('next/navigation', () => ({
  useParams: () => ({ itemId: route.itemId }),
  useSearchParams: () => route.search,
  notFound: route.notFound,
}));

const screenProps = vi.hoisted(() => vi.fn());
vi.mock('@/features/collection/components/CollectionItemDetailScreen', () => ({
  CollectionItemDetailScreen: (props: unknown) => {
    screenProps(props);
    return null;
  },
}));

beforeEach(() => {
  route.notFound.mockClear();
  screenProps.mockClear();
});

describe('CollectionItemDetailRoute', () => {
  it('주소의 저장물 번호와 진입 화면으로 상세를 그린다', () => {
    route.itemId = '7';
    route.search = new URLSearchParams('from=bookmarked');
    render(<CollectionItemDetailRoute />);

    expect(screenProps).toHaveBeenCalledWith(
      expect.objectContaining({
        itemId: 7,
        navigation: expect.objectContaining({
          backHref: ROUTES.collectionBookmarked,
        }),
      }),
    );
  });

  it('저장물 번호가 숫자가 아니면 404 로 보낸다', () => {
    route.itemId = 'abc';
    route.search = new URLSearchParams();
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => render(<CollectionItemDetailRoute />)).toThrow(
      'NEXT_NOT_FOUND',
    );
    // React 가 실패한 렌더를 다시 시도해 여러 번 불릴 수 있다 — 불렸는지와 상세를 그리지 않았는지만 본다
    expect(route.notFound).toHaveBeenCalled();
    expect(screenProps).not.toHaveBeenCalled();
  });
});
