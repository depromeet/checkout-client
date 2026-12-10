// 잡으려는 실패: 칸을 벗어나도 바뀐 메모를 보내지 않거나 바뀌지 않은 메모를 보내는 것, 비운 메모를 저장으로 보내는 것,
// 휴지통이 확인 창 · 알림 없이 지우거나 [실행취소]가 지우기 전 메모로 되돌리지 않는 것,
// 저장 실패를 알리지 않거나 쓴 글을 날리는 것, 없는 저장물(404)을 실패로 알리는 것,
// 동의를 철회한 동안 메모를 고치게 하거나 안내 창을 띄우지 않는 것, 모르고 보낸 저장이 동의 403 으로 막혀도 안내 창을 띄우지 않는 것,
// 동의를 철회한 동안 칸이 켜진 모양이거나 칸을 누른 뒤(안내 창을 닫은 뒤) 꺼진 칸에 포커스가 남는 것,
// 쓰다가 200자에 닿은 안내가 아래 고정 [원문 보기]에 가려 보이지 않는 것.
// 메모 뮤테이션 훅만 흉내 낸다 (C-35)
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import { CollectionItemMemo } from '@/features/collection/components/CollectionItemMemo';
import type { DetailToast } from '@/features/collection/utils';
import { ApiError } from '@/lib/api/api-error';
import { getItemSchema } from '@/lib/api/get-item.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';

interface MemoCallbacks {
  onSuccess: (result: { memo: string | null }) => void;
  onError: (error: Error) => void;
}

const { updateMemo } = vi.hoisted(() => ({
  updateMemo: vi.fn<(memo: string | null, options: MemoCallbacks) => void>(),
}));

vi.mock('@/features/collection/collection-queries', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useUpdateItemMemo: () => ({ mutate: updateMemo }),
}));

const onConsentRequired = vi.fn();
const onNotify = vi.fn<(toast: DetailToast) => void>();

function apiError(status: number, code: string | null = null) {
  return new ApiError({
    kind: 'http',
    message: '실패',
    url: '/api/v1/items/7/memo',
    status,
    code,
  });
}

/** 보낸 메모를 서버처럼 다듬어 성공으로 돌려준다 */
function succeed() {
  updateMemo.mockImplementation((memo, { onSuccess }) => {
    const saved = memo === null ? '' : memo.trim();
    onSuccess({ memo: saved === '' ? null : saved });
  });
}

function fail(error: Error) {
  updateMemo.mockImplementation((_, { onError }) => onError(error));
}

function renderMemo(
  patch: Partial<z.input<typeof getItemSchema>> = {},
  consentWithdrawn = false,
) {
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
    memo: '주말에 갈 곳',
    category: { code: 'PLACE', name: '맛집·장소' },
    processStatus: 'DONE',
    failReason: null,
    retry: 'HIDDEN',
    linkOnly: false,
    reclassify: 'HIDDEN',
    reclassifyResult: null,
    ...patch,
  } satisfies z.input<typeof getItemSchema>);
  render(
    <QueryClientProvider client={makeQueryClient()}>
      <CollectionItemMemo
        item={item}
        consentWithdrawn={consentWithdrawn}
        onConsentRequired={onConsentRequired}
        onNotify={onNotify}
      />
    </QueryClientProvider>,
  );
  return screen.getByRole('textbox', { name: '메모' });
}

// 상세 [원문 보기] 칸 높이 — jsdom 은 배치를 하지 않아 심는다
const BAR_HEIGHT = 80;
// jsdom 에는 scrollIntoView 가 없다
const scrollIntoView = vi.fn<(options?: ScrollIntoViewOptions) => void>();

beforeEach(() => {
  Element.prototype.scrollIntoView = scrollIntoView;
  scrollIntoView.mockReset();
  updateMemo.mockReset();
  onConsentRequired.mockReset();
  onNotify.mockReset();
});

afterEach(() => {
  document.querySelectorAll('[data-bottom-bar]').forEach((bar) => bar.remove());
  Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
});

describe('CollectionItemMemo', () => {
  it('메모가 없어도 칸을 보이고, 쓰고 칸을 벗어나면 그 메모를 보낸다', async () => {
    succeed();
    const field = renderMemo({ memo: null });

    await userEvent.type(field, '주말에 갈 곳');
    await userEvent.tab();

    expect(updateMemo).toHaveBeenCalledExactlyOnceWith(
      '주말에 갈 곳',
      expect.anything(),
    );
  });

  it('앞뒤 공백만 바꾸고 칸을 벗어나면 보내지 않는다', async () => {
    const field = renderMemo();

    await userEvent.type(field, '  ');
    await userEvent.tab();

    expect(updateMemo).not.toHaveBeenCalled();
  });

  it('비우고 칸을 벗어나면 지우고 [실행취소] 알림을 띄운다', async () => {
    succeed();
    const field = renderMemo();

    await userEvent.clear(field);
    await userEvent.tab();

    expect(updateMemo).toHaveBeenCalledExactlyOnceWith(null, expect.anything());
    expect(onNotify).toHaveBeenCalledExactlyOnceWith({
      message: '메모를 삭제했어요.',
      status: 'default',
      undo: expect.any(Function),
    });
  });

  it('휴지통은 확인 창 없이 지우고, [실행취소]는 지우기 전 메모로 다시 보낸다', async () => {
    succeed();
    renderMemo();

    await userEvent.click(screen.getByRole('button', { name: '메모 지우기' }));
    expect(updateMemo).toHaveBeenLastCalledWith(null, expect.anything());

    const [[toast]] = onNotify.mock.calls;
    if (toast === undefined || toast.undo === null)
      throw new Error('실행취소가 없다');
    toast.undo();
    expect(updateMemo).toHaveBeenLastCalledWith(
      '주말에 갈 곳',
      expect.anything(),
    );
  });

  it('저장에 실패하면 알리고 쓴 글을 그대로 둔다', async () => {
    fail(apiError(500));
    const field = renderMemo();

    await userEvent.type(field, ' 두 군데');
    await userEvent.tab();

    expect(onNotify).toHaveBeenCalledExactlyOnceWith({
      message: '메모를 저장하지 못했어요.',
      status: 'negative',
      undo: null,
    });
    expect(field).toHaveValue('주말에 갈 곳 두 군데');
  });

  it('없는 저장물(404)은 실패로 알리지 않는다 — 상세가 정리하고 돌아간다', async () => {
    fail(apiError(404, 'ITEM_NOT_FOUND'));
    const field = renderMemo();

    await userEvent.type(field, ' 두 군데');
    await userEvent.tab();

    expect(onNotify).not.toHaveBeenCalled();
  });

  it('200자에 닿으면 칸 아래에 알린다', () => {
    renderMemo({ memo: '가'.repeat(200) });

    expect(field()).toHaveAccessibleDescription(
      '메모는 200자까지 입력할 수 있어요.',
    );
  });

  it('쓰다가 200자에 닿으면 안내를 아래 고정 칸 위로 올려 보인다', async () => {
    const bar = document.createElement('div');
    bar.setAttribute('data-bottom-bar', '');
    vi.spyOn(bar, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({
        y: window.innerHeight - BAR_HEIGHT,
        height: BAR_HEIGHT,
      }),
    );
    document.body.append(bar);
    const memo = renderMemo({ memo: '가'.repeat(199) });

    await userEvent.type(memo, '나');

    const helper = screen.getByText('메모는 200자까지 입력할 수 있어요.');
    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect(scrollIntoView.mock.contexts[0]).toBe(helper);
    expect(helper.style.scrollMarginBottom).toBe(`${BAR_HEIGHT}px`);
  });

  it('200자 메모를 열기만 하면 화면을 움직이지 않는다', () => {
    renderMemo({ memo: '가'.repeat(200) });

    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('동의를 철회한 동안은 읽기만 되고, 칸이나 휴지통을 누르면 보내지 않고 안내 창을 띄운다', async () => {
    const field = renderMemo({}, true);

    expect(field).toHaveAttribute('readonly');
    // 시안 Text Area Disabled 모양이되, 누르면 안내 창을 띄워야 해 disabled 가 아니다
    expect(field).toHaveAttribute('aria-disabled', 'true');
    expect(field).toBeEnabled();
    await userEvent.click(field);
    expect(field).not.toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: '메모 지우기' }));

    expect(onConsentRequired).toHaveBeenCalledTimes(2);
    expect(updateMemo).not.toHaveBeenCalled();
  });

  it('동의를 철회한 동안 키보드로 들어온 칸에서 글자를 누르면 안내 창을 띄우고 포커스를 남기지 않는다', async () => {
    const field = renderMemo({}, true);

    // 들어오기만 해서는 띄우지 않는다 — 창을 닫으면 포커스가 칸으로 돌아와 다시 열린다
    field.focus();
    expect(onConsentRequired).not.toHaveBeenCalled();
    await userEvent.keyboard('a');

    expect(field).not.toHaveFocus();
    expect(onConsentRequired).toHaveBeenCalledOnce();
    expect(updateMemo).not.toHaveBeenCalled();
  });

  it('모르고 보낸 저장이 동의 403 으로 막히면 실패 알림 대신 안내 창을 띄운다', async () => {
    fail(apiError(403, 'AUTH_TERMS_AGREEMENT_REQUIRED'));
    const field = renderMemo();

    await userEvent.type(field, ' 두 군데');
    await userEvent.tab();

    expect(onConsentRequired).toHaveBeenCalledOnce();
    expect(onNotify).not.toHaveBeenCalled();
  });
});

function field() {
  return screen.getByRole('textbox', { name: '메모' });
}
