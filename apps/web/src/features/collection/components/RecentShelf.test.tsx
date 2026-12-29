// 잡으려는 실패: 화면 밖에서 모션이 끝나거나, 탭 복귀·데이터 변경으로 다시 재생되거나,
// 동작 줄이기·느린 이미지·키보드 이동에서 대체 그래픽이 숨은 채 남는 것.
// 하단 탭보다 앞에 있는 담기 버튼의 높이를 대신 재어, 탭에 가린 선반에서 모션이 시작되는 것(#380 리뷰).
// jsdom에 없는 화면 관찰·미디어 질의만 브라우저 경계에서 흉내 낸다(C-35).
import { Activity, type ReactNode, StrictMode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CollectionAddMenu } from '@/features/collection/components/CollectionAddMenu';
import { CollectionAddMenuRequest } from '@/features/collection/components/CollectionAddMenuRequest';
import { RecentShelf } from '@/features/collection/components/RecentShelf';
import { AppBottomNav } from '@/features/navigation/components/AppBottomNav';
import { getItemSummarySchema } from '@/lib/api/get-item-summary.schema';

// 하단 탭이 라우터를 읽는다
vi.mock('next/navigation', () => ({
  usePathname: () => '/collection',
  useRouter: () => ({}),
}));

interface VisibilityEntry {
  target: Element;
  isIntersecting: boolean;
  intersectionRatio: number;
}

class VisibilityObserver {
  static instances: VisibilityObserver[] = [];
  targets = new Set<Element>();
  constructor(
    readonly callback: (entries: VisibilityEntry[]) => void,
    readonly options: IntersectionObserverInit,
  ) {
    VisibilityObserver.instances.push(this);
  }
  observe(target: Element) {
    this.targets.add(target);
  }
  unobserve(target: Element) {
    this.targets.delete(target);
  }
  disconnect() {
    this.targets.clear();
  }
}

class MotionPreference extends EventTarget {
  matches = false;
}
let motionPreference: MotionPreference;

beforeEach(() => {
  window.sessionStorage.clear();
  VisibilityObserver.instances = [];
  motionPreference = new MotionPreference();
  vi.stubGlobal('matchMedia', () => motionPreference);
  vi.stubGlobal('IntersectionObserver', VisibilityObserver);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const queryClient = new QueryClient();

/** 빈 칸의 + 가 담기 메뉴를 열어, 메뉴를 둔 화면 안에 그린다 */
function AddMenuScreen({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <CollectionAddMenuRequest>
        <CollectionAddMenu hideUnfinished={false}>{children}</CollectionAddMenu>
      </CollectionAddMenuRequest>
    </QueryClientProvider>
  );
}

async function settle() {
  await act(async () => {});
}

async function showRow(row: Element, ratio = 1) {
  await act(async () => {
    for (const observer of VisibilityObserver.instances) {
      if (observer.targets.has(row))
        observer.callback([
          { target: row, isIntersecting: ratio > 0, intersectionRatio: ratio },
        ]);
    }
  });
}

function shelf() {
  return screen.getByRole('region', { name: '최근 담아둔 정보' });
}
function parts() {
  return Array.from(shelf().querySelectorAll('[data-shelf-entrance-part]'));
}

const TWO_ITEMS = getItemSummarySchema.parse({
  unconfirmed: { count: 2, lastSavedAt: null, thumbnailUrl: null },
  total: { count: 2 },
  bookmarked: { count: 0 },
  recent: [1, 2].map((itemId) => ({
    itemId,
    cardType: 'A',
    title: `저장물 ${itemId}`,
    thumbnailUrl: null,
    platform: 'BLOG',
    platformName: '블로그',
    savedAt: '2026-12-06T03:00:00Z',
    memo: null,
    confirmed: false,
    bookmarked: false,
  })),
}).recent;

describe('컬렉션 첫 진입 모션', () => {
  it('Strict Mode에서도 첫 방문을 재생하고, 각 선반이 충분히 보일 때 한 번만 나타난다', async () => {
    render(
      <StrictMode>
        <RecentShelf recent={[]} />
      </StrictMode>,
      { wrapper: AddMenuScreen },
    );
    await settle();
    expect(parts()).toHaveLength(5);
    for (const part of parts())
      expect(part).toHaveAttribute('data-entrance', 'pending');
    const firstRow = within(shelf()).getAllByRole('list')[0];
    await showRow(firstRow, 0.5);
    expect(shelf().querySelectorAll('[data-entrance="playing"]')).toHaveLength(
      0,
    );
    await showRow(firstRow);
    const playing = Array.from(
      firstRow.querySelectorAll('[data-entrance="playing"]'),
    );
    expect(playing).toHaveLength(2);
    for (const part of playing) fireEvent.animationEnd(part);
    await showRow(firstRow, 0);
    await showRow(firstRow);
    expect(firstRow.querySelector('[data-entrance]')).toBeNull();
    expect(shelf().querySelectorAll('[data-entrance="pending"]')).toHaveLength(
      3,
    );
  });

  it('담기 버튼이 하단 탭보다 앞에 있어도 하단 탭 높이만큼을 가린 곳으로 본다', async () => {
    // jsdom 은 배치를 계산하지 않아 높이만 흉내 낸다 — 홈 바가 있는 iPhone 의 하단 탭 88, 담기 버튼 48
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        return new DOMRect(0, 0, 0, this.tagName === 'NAV' ? 88 : 48);
      },
    );
    render(
      <>
        <RecentShelf recent={[]} />
        <button type="button" data-bottom-bar>
          담기
        </button>
        <AppBottomNav activeTab="/collection" />
      </>,
      { wrapper: AddMenuScreen },
    );
    await settle();

    expect(
      VisibilityObserver.instances.map(({ options }) => options.rootMargin),
    ).toEqual(['0px 0px -88px 0px']);
  });

  it('실제 저장물은 움직이지 않고, 조회 갱신으로 새로 생긴 빈 칸에도 모션을 붙이지 않는다', async () => {
    const view = render(<RecentShelf recent={TWO_ITEMS} />, {
      wrapper: AddMenuScreen,
    });
    await settle();
    expect(parts()).toHaveLength(2);
    const rows = within(shelf()).getAllByRole('list');
    expect(rows[0].querySelector('[data-entrance]')).toBeNull();
    expect(
      within(rows[0]).getByRole('link', { name: /저장물 1/ }),
    ).toBeVisible();
    await showRow(rows[1]);
    for (const part of parts()) fireEvent.animationEnd(part);
    view.rerender(<RecentShelf recent={[]} />);
    await settle();
    expect(shelf().querySelector('[data-entrance]')).toBeNull();
  });

  it('OPEN 모션을 기다리는 동안 저장물이 들어오면 새 간판과 저장물을 숨기지 않는다', async () => {
    const view = render(<RecentShelf recent={[]} />, {
      wrapper: AddMenuScreen,
    });
    await settle();
    view.rerender(<RecentShelf recent={TWO_ITEMS} />);
    await settle();
    const sign = shelf().querySelector('img');
    expect(sign).not.toHaveAttribute('data-entrance');
    expect(
      within(shelf()).getAllByRole('list')[0].querySelector('[data-entrance]'),
    ).toBeNull();
  });

  it('화면을 떠나면 대기 중인 그림도 완성 상태로 바꾸고 Activity 복귀 때 재생하지 않는다', async () => {
    const view = render(
      <Activity mode="visible">
        <RecentShelf recent={[]} />
      </Activity>,
      { wrapper: AddMenuScreen },
    );
    await settle();
    view.rerender(
      <Activity mode="hidden">
        <RecentShelf recent={[]} />
      </Activity>,
    );
    view.rerender(
      <Activity mode="visible">
        <RecentShelf recent={[]} />
      </Activity>,
    );
    await settle();
    expect(shelf().querySelector('[data-entrance]')).toBeNull();
    await showRow(within(shelf()).getAllByRole('list')[0]);
    expect(shelf().querySelector('[data-entrance]')).toBeNull();
  });

  it('라우트가 완전히 제거됐다 다시 들어와도 같은 탭 세션에서는 재생하지 않는다', async () => {
    const view = render(<RecentShelf recent={[]} />, {
      wrapper: AddMenuScreen,
    });
    await settle();
    view.unmount();
    render(<RecentShelf recent={[]} />, { wrapper: AddMenuScreen });
    await settle();
    expect(shelf().querySelector('[data-entrance]')).toBeNull();
  });

  it('동작 줄이기에서는 완성 상태로 보이고, 도중에 켜도 숨은 그림을 즉시 보인다', async () => {
    motionPreference.matches = true;
    const view = render(<RecentShelf recent={[]} />, {
      wrapper: AddMenuScreen,
    });
    await settle();
    expect(shelf().querySelector('[data-entrance]')).toBeNull();
    view.unmount();
    window.sessionStorage.clear();
    motionPreference.matches = false;
    render(<RecentShelf recent={[]} />, { wrapper: AddMenuScreen });
    await settle();
    motionPreference.matches = true;
    act(() => {
      motionPreference.dispatchEvent(new Event('change'));
    });
    expect(shelf().querySelector('[data-entrance]')).toBeNull();
  });

  it('이미지가 늦으면 대기를 끝내고, 나중에 받아도 모션을 시작하지 않는다', async () => {
    vi.useFakeTimers();
    render(<RecentShelf recent={[]} />, { wrapper: AddMenuScreen });
    await settle();
    const row = within(shelf()).getAllByRole('list')[0];
    let completeImage = () => {};
    const decoded = new Promise<void>((resolve) => {
      completeImage = resolve;
    });
    for (const image of row.querySelectorAll('img')) {
      Object.defineProperty(image, 'complete', { value: false });
      image.decode = () => decoded;
    }
    await showRow(row);
    expect(row.querySelectorAll('[data-entrance="pending"]')).toHaveLength(2);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3_000);
    });
    expect(row.querySelector('[data-entrance]')).toBeNull();
    await act(async () => {
      completeImage();
    });
    expect(row.querySelector('[data-entrance]')).toBeNull();
  });

  it('보이기 전에 키보드로 + 버튼에 닿으면 즉시 보여 준다', async () => {
    render(<RecentShelf recent={[]} />, { wrapper: AddMenuScreen });
    await settle();
    const button = within(shelf()).getByRole('button', {
      name: '정보 가져오기',
    });
    expect(button).toHaveAttribute('data-entrance', 'pending');
    fireEvent.focusIn(button);
    expect(button).not.toHaveAttribute('data-entrance');
  });
});
