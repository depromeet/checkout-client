// 잡으려는 실패: 탭에 서버가 준 개수를 붙이지 않거나 다른 칸의 개수를 붙이는 것,
// 토스트가 정한 시간(저장 실패 3초)보다 빨리 · 늦게 사라지는 것, 마우스를 올려 두거나 키보드 초점이 안에 있는데도 사라지는 것,
// 손가락으로 누른 것을 마우스처럼 붙잡아 휴대폰에서 토스트가 남는 것
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getImportItemsSchema } from '@/features/import/api/get-import-items.schema';
import { getImportLimitsSchema } from '@/features/import/api/get-import-limits.schema';
import { ImportScreen } from '@/features/import/components/ImportScreen';
import { importQueries } from '@/features/import/import-queries';

// 저장은 늘 연결이 끊겨 실패한다 — 저장 실패 토스트를 띄우는 길. 뮤테이션 훅만 흉내 낸다(C-35)
vi.mock('@/features/import/import-queries', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/import/import-queries')>();
  return {
    ...actual,
    useSaveItem: () => ({
      isPending: false,
      mutate: (_input: unknown, options: { onError: (error: Error) => void }) =>
        options.onError(new Error('끊김')),
    }),
  };
});

const SAVE_FAILED = '링크를 저장하지 못했어요. 다시 시도해주세요.';
const RESET_AT = '2026-12-13T00:00:00+09:00';

// 정리 실패 카드 하나 — 더 확인할 카드가 없어 5초 확인이 돌지 않는다
const page = getImportItemsSchema.parse({
  counts: { all: 7, unclassified: 5 },
  items: [
    {
      itemId: 1,
      originalUrl: 'https://brunch.co.kr/@example/123',
      title: '작은 습관을 만드는 방법',
      platform: 'OTHER',
      platformName: '브런치',
      chip: 'FAILED',
      failReason: 'ACCESS_DENIED',
      retryable: false,
      memoNeeded: false,
      reclassifying: false,
      requestedAt: '2026-12-12T03:00:00Z',
      savedAt: '2026-12-12T03:00:00Z',
    },
  ],
  nextCursor: null,
});

const limits = getImportLimitsSchema.parse({
  save: { used: 0, limit: 20, resetAt: RESET_AT },
  retry: { used: 0, limit: 5, resetAt: RESET_AT },
  reclassify: { used: 0, limit: 5, resetAt: RESET_AT },
});

function renderScreen() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  queryClient.setQueryData(importQueries.items('ALL').queryKey, {
    pages: [page],
    pageParams: [null],
  });
  queryClient.setQueryData(importQueries.limits().queryKey, limits);
  render(
    <QueryClientProvider client={queryClient}>
      <ImportScreen />
    </QueryClientProvider>,
  );
}

function failSave() {
  fireEvent.change(screen.getByRole('textbox', { name: '링크' }), {
    target: { value: 'https://example.com/a' },
  });
  fireEvent.click(screen.getByRole('button', { name: '링크 담기' }));
}

const toastBox = () => {
  const box = screen.getByText(SAVE_FAILED).closest('.absolute');
  if (!(box instanceof HTMLElement)) throw new Error('토스트 자리가 없다');
  return box;
};

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('ImportScreen', () => {
  it('탭 이름 옆에 서버가 준 개수를 붙인다', () => {
    renderScreen();

    expect(screen.getByRole('tab', { name: '전체 7' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: '미분류 5' })).toBeInTheDocument();
  });

  it('저장 실패 토스트는 3초 뒤 사라진다', () => {
    renderScreen();
    failSave();

    act(() => vi.advanceTimersByTime(2_999));
    expect(screen.getByText(SAVE_FAILED)).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText(SAVE_FAILED)).not.toBeInTheDocument();
  });

  it('마우스를 올려 둔 동안은 사라지지 않고, 떠나면 다시 3초를 센다', () => {
    renderScreen();
    failSave();

    fireEvent.pointerEnter(toastBox(), { pointerType: 'mouse' });
    act(() => vi.advanceTimersByTime(10_000));
    expect(screen.getByText(SAVE_FAILED)).toBeInTheDocument();

    fireEvent.pointerLeave(toastBox(), { pointerType: 'mouse' });
    act(() => vi.advanceTimersByTime(3_000));
    expect(screen.queryByText(SAVE_FAILED)).not.toBeInTheDocument();
  });

  it('손가락으로 누른 것은 붙잡지 않는다', () => {
    renderScreen();
    failSave();

    fireEvent.pointerEnter(toastBox(), { pointerType: 'touch' });
    act(() => vi.advanceTimersByTime(3_000));
    expect(screen.queryByText(SAVE_FAILED)).not.toBeInTheDocument();
  });

  it('키보드 초점이 안에 있는 동안은 사라지지 않는다', () => {
    renderScreen();
    failSave();

    fireEvent.focusIn(toastBox());
    act(() => vi.advanceTimersByTime(10_000));
    expect(screen.getByText(SAVE_FAILED)).toBeInTheDocument();

    fireEvent.focusOut(toastBox(), { relatedTarget: document.body });
    act(() => vi.advanceTimersByTime(3_000));
    expect(screen.queryByText(SAVE_FAILED)).not.toBeInTheDocument();
  });
});
