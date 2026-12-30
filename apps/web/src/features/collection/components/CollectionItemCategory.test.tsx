// 잡으려는 실패: 카테고리 줄을 눌러도 고르기 시트가 열리지 않는 것, 고른 카테고리가 아닌 값을 보내는 것,
// 지금과 같은 것을 골랐다고 보내지 않아 서버가 직접 고른 것으로 기억하지 못하는 것,
// 미분류에서 아무것도 고르지 않고 [확인]이 눌리는 것, 실패를 알리지 않는 것,
// 동의를 철회한 동안 › 가 보이거나 줄이 눌리는 것(시안대로 숨김), 모르고 보낸 고르기가 동의 403 으로 막혀도 안내 창을 띄우지 않는 것,
// 숨겨 살려 둔 앞 상세의 시트 라디오와 묶음 이름이 겹쳐 선택 표시가 옮겨 가지 않는 것(QA).
// 카테고리 목록은 캐시에 심고 고르기 뮤테이션 훅만 흉내 낸다 (C-35)
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import { getCategoriesSchema } from '@/features/collection/api/get-categories.schema';
import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionItemCategory } from '@/features/collection/components/CollectionItemCategory';
import type { DetailToast } from '@/features/collection/utils';
import { ApiError } from '@/lib/api/api-error';
import type { CategoryCode } from '@/lib/api/collection-item.schema';
import { getItemSchema } from '@/lib/api/get-item.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';

interface CategoryCallbacks {
  onSuccess: () => void;
  onError: (error: Error) => void;
}

const { chooseCategory } = vi.hoisted(() => ({
  chooseCategory: {
    mutate: vi.fn<(code: CategoryCode, options: CategoryCallbacks) => void>(),
    isPending: false,
  },
}));

vi.mock('@/features/collection/collection-queries', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useChooseItemCategory: () => chooseCategory,
}));

const onConsentRequired = vi.fn();
const onNotify = vi.fn<(toast: DetailToast) => void>();

function apiError(status: number, code: string | null = null) {
  return new ApiError({
    kind: 'http',
    message: '실패',
    url: '/api/v1/items/7/category',
    status,
    code,
  });
}

function renderCategory(
  patch: Partial<z.input<typeof getItemSchema>> = {},
  consentWithdrawn = false,
  copies = 1,
) {
  const queryClient = makeQueryClient();
  queryClient.setQueryData(
    collectionQueries.categories().queryKey,
    getCategoriesSchema.parse({
      categories: [
        { code: 'PLACE', name: '맛집·장소' },
        { code: 'DESIGN', name: '디자인·아이디어' },
        { code: 'ETC', name: '기타' },
      ],
    }),
  );
  const item = getItemSchema.parse({
    itemId: 7,
    title: '주말 브런치 맛집 정리',
    thumbnailUrl: null,
    platform: 'BLOG',
    platformName: '블로그',
    savedAt: '2026-12-12T03:00:00Z',
    originalUrl: 'https://example.com/post',
    confirmed: true,
    bookmarked: false,
    memo: null,
    category: { code: 'DESIGN', name: '디자인·아이디어' },
    processStatus: 'DONE',
    failReason: null,
    retry: 'HIDDEN',
    linkOnly: false,
    reclassify: 'HIDDEN',
    reclassifyResult: null,
    ...patch,
  } satisfies z.input<typeof getItemSchema>);
  // 다른 화면에 갔다 와도 앞 상세는 숨겨 살아 있다(cacheComponents 의 <Activity>) — 상세 여러 개가 한 문서에 있는 것을 흉내 낸다
  render(
    <QueryClientProvider client={queryClient}>
      {Array.from({ length: copies }, (_, index) => (
        <CollectionItemCategory
          key={index}
          item={item}
          consentWithdrawn={consentWithdrawn}
          onConsentRequired={onConsentRequired}
          onNotify={onNotify}
        />
      ))}
    </QueryClientProvider>,
  );
}

async function openSheet() {
  await userEvent.click(screen.getByRole('button', { name: /카테고리/ }));
  return screen.getByRole('dialog', { name: '카테고리 변경' });
}

// jsdom 은 dialog 의 showModal · close 가 없다 — open 속성만 바꾸는 흉내로 채운다(공용 Dialog 테스트와 같음)
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false;
  });
  chooseCategory.mutate.mockReset();
  chooseCategory.isPending = false;
  onConsentRequired.mockReset();
  onNotify.mockReset();
});

describe('CollectionItemCategory', () => {
  it('줄을 누르면 지금 카테고리가 골라진 시트가 열리고, 다른 것을 골라 [확인]하면 그것을 보낸다', async () => {
    renderCategory();

    await openSheet();
    expect(
      screen.getByRole('radio', { name: '디자인·아이디어' }),
    ).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: '맛집·장소' }));
    await userEvent.click(screen.getByRole('button', { name: '확인' }));

    expect(chooseCategory.mutate).toHaveBeenCalledExactlyOnceWith(
      'PLACE',
      expect.anything(),
    );
  });

  it('앞 상세가 숨어 남아 있어도 시트를 열면 지금 카테고리가 골라져 있고, 누르는 대로 선택이 옮겨 간다', async () => {
    renderCategory({}, false, 2);

    const [, opener] = screen.getAllByRole('button', { name: /카테고리/ });
    if (opener === undefined) throw new Error('뒤 상세의 카테고리 줄이 없다');
    await userEvent.click(opener);
    const sheet = screen.getByRole('dialog', { name: '카테고리 변경' });

    expect(
      within(sheet).getByRole('radio', { name: '디자인·아이디어' }),
    ).toBeChecked();
    await userEvent.click(
      within(sheet).getByRole('radio', { name: '맛집·장소' }),
    );
    expect(
      within(sheet).getByRole('radio', { name: '맛집·장소' }),
    ).toBeChecked();
  });

  it('X 버튼 없이 Esc(cancel)로 고르지 않고 닫는다', async () => {
    renderCategory();
    const sheet = await openSheet();

    expect(
      screen.queryByRole('button', { name: '닫기' }),
    ).not.toBeInTheDocument();
    fireEvent(sheet, new Event('cancel', { cancelable: true }));

    expect(sheet).not.toHaveAttribute('open');
    expect(chooseCategory.mutate).not.toHaveBeenCalled();
  });

  it('지금 카테고리 그대로 [확인]해도 직접 고른 것으로 보낸다', async () => {
    renderCategory({ category: { code: 'ETC', name: '기타' } });

    await openSheet();
    await userEvent.click(screen.getByRole('button', { name: '확인' }));

    expect(chooseCategory.mutate).toHaveBeenCalledExactlyOnceWith(
      'ETC',
      expect.anything(),
    );
  });

  it('미분류는 아무것도 골라져 있지 않아 고르기 전에는 [확인]을 누를 수 없다', async () => {
    renderCategory({ category: null });

    await openSheet();

    expect(screen.getByRole('button', { name: '확인' })).toBeDisabled();
  });

  it('실패하면 시트를 닫고 알린다', async () => {
    chooseCategory.mutate.mockImplementation((_, { onError }) =>
      onError(apiError(500)),
    );
    renderCategory();

    const sheet = await openSheet();
    await userEvent.click(screen.getByRole('radio', { name: '기타' }));
    await userEvent.click(screen.getByRole('button', { name: '확인' }));

    expect(sheet).not.toHaveAttribute('open');
    expect(onNotify).toHaveBeenCalledExactlyOnceWith({
      message: '카테고리를 바꾸지 못했어요.',
      status: 'negative',
      undo: null,
    });
  });

  it('동의를 철회한 동안은 › 없이 글자만 보이고 누를 수 없다(시안 3177:30605)', () => {
    renderCategory({}, true);

    expect(
      screen.queryByRole('button', { name: /카테고리/ }),
    ).not.toBeInTheDocument();
    expect(screen.getByText('디자인·아이디어')).toBeInTheDocument();
  });

  it('모르고 보낸 고르기가 동의 403 으로 막히면 실패 알림 대신 안내 창을 띄운다', async () => {
    chooseCategory.mutate.mockImplementation((_, { onError }) =>
      onError(apiError(403, 'AUTH_TERMS_AGREEMENT_REQUIRED')),
    );
    renderCategory();

    await openSheet();
    await userEvent.click(screen.getByRole('radio', { name: '기타' }));
    await userEvent.click(screen.getByRole('button', { name: '확인' }));

    expect(onConsentRequired).toHaveBeenCalledOnce();
    expect(onNotify).not.toHaveBeenCalled();
  });
});
