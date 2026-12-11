// 잡으려는 실패: 재분류할 수 있는데(AVAILABLE) [다시 분류하기]가 막히거나 막혀야 할 때(메모를 고치지 않음 · 한도 · 재분류 중) 눌리는 것,
// 누르면 재분류를 보내지 않는 것, 남은 횟수를 다시 정리 한도로 세는 것,
// 정리 실패 메모 자동 분류 중에 재분류 칸이 정리 상태 칸과 함께 두 번 보이는 것(#266),
// 동의를 철회한 동안 재분류를 보내거나 모르고 보낸 403 에 안내 창 · 내 정보 다시 받기가 없는 것(COMMON-03).
// 한도는 캐시에 심고 재분류 뮤테이션 훅만 흉내 낸다 (C-35)
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import { CollectionItemReclassify } from '@/features/collection/components/CollectionItemReclassify';
import { memberQueries } from '@/features/member/member-queries';
import { ApiError } from '@/lib/api/api-error';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import { getItemSchema } from '@/lib/api/get-item.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { itemQueries } from '@/lib/query/item-queries';

const { reclassify } = vi.hoisted(() => ({
  reclassify: { mutate: vi.fn(), isPending: false },
}));

vi.mock('@/features/collection/collection-queries', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useReclassifyItem: () => reclassify,
}));

const RESET_AT = '2026-12-12T15:00:00Z';

function renderReclassify(
  patch: Partial<z.input<typeof getItemSchema>>,
  consentWithdrawn = false,
) {
  const onConsentRequired = vi.fn();
  const queryClient = makeQueryClient();
  queryClient.setQueryData(
    itemQueries.limits().queryKey,
    getImportLimitsSchema.parse({
      save: { used: 0, limit: 20, resetAt: RESET_AT },
      retry: { used: 4, limit: 5, resetAt: RESET_AT },
      reclassify: { used: 1, limit: 5, resetAt: RESET_AT },
    }),
  );
  const item = getItemSchema.parse({
    itemId: 7,
    title: null,
    thumbnailUrl: null,
    platform: 'OTHER',
    platformName: 'Instagram',
    savedAt: '2026-12-12T03:00:00Z',
    originalUrl: 'https://www.instagram.com/p/abc',
    confirmed: true,
    bookmarked: false,
    memo: '주말에 갈 곳',
    category: null,
    processStatus: 'DONE',
    failReason: null,
    retry: 'HIDDEN',
    linkOnly: true,
    reclassify: 'AVAILABLE',
    reclassifyResult: null,
    ...patch,
  } satisfies z.input<typeof getItemSchema>);
  render(
    <QueryClientProvider client={queryClient}>
      <CollectionItemReclassify
        item={item}
        consentWithdrawn={consentWithdrawn}
        onConsentRequired={onConsentRequired}
      />
    </QueryClientProvider>,
  );
  return { queryClient, onConsentRequired };
}

describe('CollectionItemReclassify', () => {
  beforeEach(() => {
    reclassify.mutate.mockReset();
    reclassify.isPending = false;
  });

  it('재분류할 수 있으면 [다시 분류하기]가 재분류를 보내고 재분류 한도로 남은 횟수를 센다', async () => {
    renderReclassify({});

    const button = screen.getByRole('button', { name: /다시 분류하기/ });
    expect(button).toBeEnabled();
    expect(button).toHaveTextContent('오늘 4회 남음');
    await userEvent.click(button);
    expect(reclassify.mutate).toHaveBeenCalledOnce();
  });

  it.each(['MEMO_NOT_CHANGED', 'LIMIT_REACHED'] as const)(
    '재분류할 수 없으면(%s) [다시 분류하기]를 누를 수 없다',
    (state) => {
      renderReclassify({ reclassify: state });

      expect(
        screen.getByRole('button', { name: /다시 분류하기/ }),
      ).toBeDisabled();
    },
  );

  it('재분류 중이거나 보내는 동안은 누를 수 없고 분류 중으로 보인다', () => {
    reclassify.isPending = true;
    renderReclassify({});

    const button = screen.getByRole('button', { name: /분류 중/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('직접 재분류 중에는 분류 중 옆에 남은 횟수를 보인다', () => {
    renderReclassify({ reclassify: 'IN_PROGRESS' });
    expect(screen.getByRole('button', { name: /분류 중/ })).toHaveTextContent(
      '오늘 4회 남음',
    );
  });

  it('정리 실패 저장물의 메모 자동 분류 중에는 칸을 그리지 않는다 — 정리 상태 칸이 안내한다', () => {
    renderReclassify({
      reclassify: 'IN_PROGRESS',
      processStatus: 'FAILED',
      failReason: 'TEMPORARY',
      linkOnly: false,
    });

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('동의를 철회한 동안은 재분류를 보내지 않고 안내 창을 띄운다', async () => {
    const { onConsentRequired } = renderReclassify({}, true);

    const button = screen.getByRole('button', { name: /다시 분류하기/ });
    expect(button).toBeEnabled();
    await userEvent.click(button);
    expect(reclassify.mutate).not.toHaveBeenCalled();
    expect(onConsentRequired).toHaveBeenCalledOnce();
  });

  it('모르고 보냈다가 동의 철회로 막히면(403) 안내 창을 띄우고 내 정보를 다시 받는다', async () => {
    reclassify.mutate.mockImplementation(
      (_: undefined, options: { onError: (error: Error) => void }) =>
        options.onError(
          new ApiError({
            kind: 'http',
            message: '동의 필요',
            url: '/api/v1/items/7/reclassify',
            status: 403,
            code: 'AUTH_TERMS_AGREEMENT_REQUIRED',
          }),
        ),
    );
    const { queryClient, onConsentRequired } = renderReclassify({});
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');

    await userEvent.click(
      screen.getByRole('button', { name: /다시 분류하기/ }),
    );
    expect(onConsentRequired).toHaveBeenCalledOnce();
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: memberQueries.me().queryKey,
    });
  });
});
