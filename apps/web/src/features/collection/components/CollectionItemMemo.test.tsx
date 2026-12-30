// 잡으려는 실패: [저장]을 누르지 않았는데 저장되거나 눌러도 보내지 않는 것, 글자가 그대로라고 [저장]을 눌러도 보내지 않는 것(하루 분류 횟수를 다 쓴 날 쓴 메모를 분류할 수 없다), 비운 메모를 저장으로 보내는 것,
// [취소]가 쓰던 글을 남기는 것, 쓰는 동안 [삭제]가 보이는 것, [실행취소]가 지우기 전 메모로 되돌리지 않는 것,
// 저장 실패를 알리지 않거나 쓴 글을 날리는 것, 없는 저장물(404)을 실패로 알리는 것,
// 고치고 저장하지 않은 채 뒤로 갔는데 묻지 않고 나가는 것, [계속 쓰기] 뒤 다음 뒤로 가기에 묻지 않는 것, [나가기]로도 나가지 못하는 것,
// 동의를 철회한 동안 고치게 하거나 안내 창을 띄우지 않는 것, 칸을 누른 뒤 꺼진 칸에 포커스가 남는 것.
// 메모 뮤테이션 훅만 흉내 낸다 (C-35). 뒤로 가기는 jsdom 의 진짜 방문 기록을 움직인다
import { useState } from 'react';

import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import { CollectionItemMemo } from '@/features/collection/components/CollectionItemMemo';
import type { DetailToast } from '@/features/collection/utils';
import { ApiError } from '@/lib/api/api-error';
import { type ItemDetail, getItemSchema } from '@/lib/api/get-item.schema';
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
  useUpdateItemMemo: () => ({ mutate: updateMemo, isPending: false }),
}));

const onConsentRequired = vi.fn();
const onNotify = vi.fn<(toast: DetailToast) => void>();
const onLeave = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
  // jsdom 은 dialog 의 showModal · close 가 없다 — open 속성만 바꾸는 흉내로 채운다
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  // 앞 시험이 남긴 앞으로 가기 칸을 자르고, 상세 앞에 목록 기록을 둔다
  window.history.pushState(null, '', '/collection/all');
  window.history.pushState(null, '', '/collection/items/7');
});

const succeed = () =>
  updateMemo.mockImplementation((memo, { onSuccess }) => onSuccess({ memo }));
const fail = (status: number, code: string | null = null) =>
  updateMemo.mockImplementation((_memo, { onError }) =>
    onError(
      new ApiError({
        kind: 'http',
        message: '실패',
        url: '/api/v1/items/7/memo',
        status,
        code,
      }),
    ),
  );

/** 상세처럼 쓰는 중인 글을 쥔다 */
function Detail({ item, withdrawn }: { item: ItemDetail; withdrawn: boolean }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <CollectionItemMemo
      item={item}
      draft={draft}
      onDraftChange={setDraft}
      consentWithdrawn={withdrawn}
      onConsentRequired={onConsentRequired}
      onNotify={onNotify}
      onLeave={onLeave}
    />
  );
}

function renderMemo(
  patch: Partial<z.input<typeof getItemSchema>> = {},
  withdrawn = false,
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
    category: { code: 'ETC', name: '기타' },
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
      <Detail item={item} withdrawn={withdrawn} />
    </QueryClientProvider>,
  );
  return screen.getByRole('textbox', { name: '메모' });
}

const button = (name: string) => screen.getByRole('button', { name });
const queryButton = (name: string) => screen.queryByRole('button', { name });

describe('CollectionItemMemo', () => {
  it('칸을 누르면 [취소] · [저장]이 나오고 [삭제]가 숨고, [저장]을 눌러야 보낸다', async () => {
    succeed();
    const field = renderMemo();
    expect(button('메모 삭제')).toBeVisible();

    await userEvent.type(field, ' 두 군데');
    expect(queryButton('메모 삭제')).not.toBeInTheDocument();
    await userEvent.click(document.body);
    expect(updateMemo).not.toHaveBeenCalled();

    await userEvent.click(button('저장'));
    expect(updateMemo).toHaveBeenCalledExactlyOnceWith(
      '주말에 갈 곳 두 군데',
      expect.anything(),
    );
    expect(onNotify).toHaveBeenCalledExactlyOnceWith({
      message: '메모를 저장했어요.',
      status: 'positive',
      undo: null,
    });
    expect(queryButton('저장')).not.toBeInTheDocument();
  });

  it('고친 것 없이 칸을 벗어나면 쓰기를 끝낸다', async () => {
    const field = renderMemo();

    await userEvent.click(field);
    expect(button('저장')).toBeVisible();
    await userEvent.click(document.body);

    expect(queryButton('저장')).not.toBeInTheDocument();
  });

  it('글자를 고치지 않아도 [저장]을 누르면 보낸다', async () => {
    succeed();
    await userEvent.click(renderMemo());
    await userEvent.click(button('저장'));

    expect(updateMemo).toHaveBeenCalledExactlyOnceWith(
      '주말에 갈 곳',
      expect.anything(),
    );
    expect(queryButton('저장')).not.toBeInTheDocument();
  });

  it('메모가 없는데 빈 채로 [저장]을 누르면 보내지 않고 쓰기를 끝낸다', async () => {
    await userEvent.type(renderMemo({ memo: null }), '  ');
    await userEvent.click(button('저장'));

    expect(updateMemo).not.toHaveBeenCalled();
    expect(queryButton('저장')).not.toBeInTheDocument();
  });

  it('[취소]를 누르면 저장된 메모로 돌아간다', async () => {
    const field = renderMemo();

    await userEvent.type(field, ' 두 군데');
    await userEvent.click(button('취소'));

    expect(field).toHaveValue('주말에 갈 곳');
    expect(updateMemo).not.toHaveBeenCalled();
  });

  it('비우고 저장하면 지운 것과 같다', async () => {
    succeed();
    const field = renderMemo();

    await userEvent.clear(field);
    await userEvent.click(button('저장'));

    expect(updateMemo).toHaveBeenCalledExactlyOnceWith(null, expect.anything());
    expect(onNotify).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ message: '메모를 삭제했어요.' }),
    );
  });

  it('[삭제]는 확인 창 없이 지우고, [실행취소]는 지우기 전 메모로 다시 보낸다', async () => {
    succeed();
    renderMemo();

    await userEvent.click(button('메모 삭제'));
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
    fail(500);
    const field = renderMemo();

    await userEvent.type(field, ' 두 군데');
    await userEvent.click(button('저장'));

    expect(onNotify).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ message: '메모를 저장하지 못했어요.' }),
    );
    expect(field).toHaveValue('주말에 갈 곳 두 군데');
    expect(button('저장')).toBeEnabled();
  });

  it('없는 저장물(404)은 실패로 알리지 않는다 — 상세가 정리하고 돌아간다', async () => {
    fail(404, 'ITEM_NOT_FOUND');

    await userEvent.type(renderMemo(), ' 두 군데');
    await userEvent.click(button('저장'));

    expect(onNotify).not.toHaveBeenCalled();
  });

  it('쓰다가 200자에 닿으면 칸 아래에 알리고 [저장]은 켜 둔다', async () => {
    const field = renderMemo({ memo: '가'.repeat(199) });
    expect(field).not.toHaveAccessibleDescription();

    await userEvent.type(field, '나');

    expect(field).toHaveAccessibleDescription(
      '메모는 200자까지 입력할 수 있어요.',
    );
    expect(button('저장')).toBeEnabled();
  });
});

describe('저장하지 않고 나가기', () => {
  const askDialog = () =>
    screen.findByRole('dialog', { name: '메모를 저장하지 않고 나갈까요?' });
  const queryDialog = () => screen.queryByRole('dialog');

  it('고친 채 뒤로 가면 상세에 남아 묻고, [계속 쓰기] 뒤에도 다시 묻는다', async () => {
    const field = renderMemo();
    await userEvent.type(field, ' 두 군데');

    window.history.back();
    await askDialog();
    expect(window.location.pathname).toBe('/collection/items/7');

    await userEvent.click(button('계속 쓰기'));
    expect(queryDialog()).not.toBeInTheDocument();
    expect(field).toHaveValue('주말에 갈 곳 두 군데');

    window.history.back();
    await askDialog();
    expect(onLeave).not.toHaveBeenCalled();
  });

  it('[나가기]를 누르면 쓰던 글을 버리고 한 번만 나간다', async () => {
    const field = renderMemo();
    await userEvent.type(field, ' 두 군데');
    window.history.back();
    await askDialog();

    await userEvent.click(button('나가기'));

    await waitFor(() => expect(onLeave).toHaveBeenCalledOnce());
    // 쥔 칸만 걷는다 — 목록으로 가는 것은 `onLeave` 가 한다
    expect(window.location.pathname).toBe('/collection/items/7');
    expect(field).toHaveValue('주말에 갈 곳');
    expect(queryDialog()).not.toBeInTheDocument();
  });

  it('고친 것이 없으면 묻지 않고 뒤로 간다', async () => {
    await userEvent.click(renderMemo());

    window.history.back();

    await waitFor(() =>
      expect(window.location.pathname).toBe('/collection/all'),
    );
    expect(queryDialog()).not.toBeInTheDocument();
  });

  it('저장한 뒤에는 묻지 않고 뒤로 간다', async () => {
    succeed();
    await userEvent.type(renderMemo(), ' 두 군데');
    await userEvent.click(button('저장'));
    // 쥔 칸은 스스로 걷힌다
    await waitFor(() => expect(window.history.state).toBeNull());

    window.history.back();

    await waitFor(() =>
      expect(window.location.pathname).toBe('/collection/all'),
    );
    expect(queryDialog()).not.toBeInTheDocument();
  });
});

describe('동의를 철회한 동안', () => {
  it('읽기만 되고, 칸이나 [삭제]를 누르면 보내지 않고 안내 창을 띄운다', async () => {
    const field = renderMemo({}, true);

    expect(field).toHaveAttribute('readonly');
    // 누르면 안내 창을 띄워야 해 disabled 가 아니다
    expect(field).toHaveAttribute('aria-disabled', 'true');
    expect(field).toBeEnabled();
    await userEvent.click(field);
    expect(field).not.toHaveFocus();
    await userEvent.click(button('메모 삭제'));

    expect(onConsentRequired).toHaveBeenCalledTimes(2);
    expect(updateMemo).not.toHaveBeenCalled();
  });

  it('키보드로 들어온 칸에서 글자를 누르면 안내 창을 띄우고 포커스를 남기지 않는다', async () => {
    const field = renderMemo({}, true);

    // 들어오기만 해서는 띄우지 않는다 — 창을 닫으면 포커스가 칸으로 돌아와 다시 열린다
    field.focus();
    expect(onConsentRequired).not.toHaveBeenCalled();
    await userEvent.keyboard('a');

    expect(field).not.toHaveFocus();
    expect(onConsentRequired).toHaveBeenCalledOnce();
  });

  it('모르고 보낸 저장이 동의 403 으로 막히면 실패 알림 대신 안내 창을 띄운다', async () => {
    fail(403, 'AUTH_TERMS_AGREEMENT_REQUIRED');

    await userEvent.type(renderMemo(), ' 두 군데');
    await userEvent.click(button('저장'));

    expect(onConsentRequired).toHaveBeenCalledOnce();
    expect(onNotify).not.toHaveBeenCalled();
  });
});
