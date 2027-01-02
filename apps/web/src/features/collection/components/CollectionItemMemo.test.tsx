// 잡으려는 실패: [저장]을 누르지 않았는데 저장되거나 눌러도 보내지 않는 것, 글자가 그대로라고 [저장]을 눌러도 보내지 않는 것(하루 분류 횟수를 다 쓴 날 쓴 메모를 분류할 수 없다), 비운 메모를 저장으로 보내는 것,
// [취소]가 쓰던 글을 남기는 것, 쓰는 동안 [삭제]가 보이는 것, [실행취소]가 지우기 전 메모로 되돌리지 않는 것,
// 저장 실패를 알리지 않거나 쓴 글을 날리는 것, 없는 저장물(404)을 실패로 알리는 것, 사파리에서 [저장]이 눌리기 전에 사라지는 것,
// 안내 · 토스트가 키보드나 칸을 가리는 것, 칸만 누르고 떠났다 돌아오면 쓰는 중으로 남는 것, 떠난 사이 실패하면 알리지 않는 것,
// 고치고 저장하지 않은 채 뒤로 갔는데 묻지 않고 나가는 것, [계속 쓰기] 뒤 다음 뒤로 가기에 묻지 않는 것, [나가기]로도 나가지 못하는 것,
// 저장하는 중 · 지운 저장물 · 위에 열린 창을 닫는 뒤로 가기에도 묻는 것, 물을 칸을 걷을 때 화면이 튀는 것,
// 뒤로 가지 않았는데 아이폰에서 한글을 쓰면 묻는 것, 쓴 글을 다 지웠는데 묻거나 뒤로 가기 · 누른 창이 한 번에 듣지 않는 것,
// 아이폰 앱에서 쓰는 중에 왼쪽 끝을 밀면 화면이 넘어가다 묻는 것, 고치기 전 · 쓰기를 끝낸 뒤에도 밀기를 막는 것,
// 동의를 철회한 동안 고치게 하거나 안내 창을 띄우지 않는 것, 칸을 누른 뒤 꺼진 칸에 포커스가 남는 것.
// 메모 저장 요청만 흉내 낸다 (C-35). 뒤로 가기는 jsdom 의 진짜 방문 기록을 움직인다
import { Activity, useState } from 'react';

import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import { toAppUserAgent } from '@checkout/shared';

import { Dialog } from '@/components/dialog/Dialog';
import type { UpdateItemMemoResult } from '@/features/collection/api/update-item-memo.schema';
import { deleteMutationKey } from '@/features/collection/collection-queries';
import { CollectionItemMemo } from '@/features/collection/components/CollectionItemMemo';
import type { DetailToast } from '@/features/collection/utils';
import { ApiError } from '@/lib/api/api-error';
import { type ItemDetail, getItemSchema } from '@/lib/api/get-item.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';

const { updateMemo } = vi.hoisted(() => ({
  updateMemo:
    vi.fn<
      (itemId: number, memo: string | null) => Promise<UpdateItemMemoResult>
    >(),
}));
vi.mock('@/features/collection/collection-api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  updateItemMemo: updateMemo,
}));

const onConsentRequired = vi.fn();
const onNotify = vi.fn<(toast: DetailToast) => void>();
const onLeave = vi.fn();
const scrollIntoView = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
  // jsdom 에는 스크롤이 없다 — 불렸는지만 본다
  Element.prototype.scrollIntoView = scrollIntoView;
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
afterEach(() => {
  vi.restoreAllMocks();
});

const succeed = () =>
  updateMemo.mockImplementation(async (_itemId, memo) => ({
    memo,
    classification: 'NONE',
  }));
const memoError = (status: number, code: string | null = null) =>
  new ApiError({
    kind: 'http',
    message: '실패',
    url: '/api/v1/items/7/memo',
    status,
    code,
  });
const fail = (status: number, code: string | null = null) =>
  updateMemo.mockRejectedValue(memoError(status, code));

interface DetailProps {
  client: QueryClient;
  item: ItemDetail;
  withdrawn: boolean;
  /** 다른 화면에 가 있으면 숨긴다 — Next 가 화면을 옮길 때 하는 것과 같다 */
  mode: 'visible' | 'hidden';
}

/** 상세처럼 쓰는 중인 글을 쥔다. 옆에 시트처럼 뒤로 가기로 닫히는 창을 하나 둔다 */
function Detail({ item, withdrawn }: Pick<DetailProps, 'item' | 'withdrawn'>) {
  const [draft, setDraft] = useState<string | null>(null);
  const [isOtherOpen, setIsOtherOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setIsOtherOpen(true)}>
        다른 창 열기
      </button>
      <Dialog
        open={isOtherOpen}
        onOpenChange={setIsOtherOpen}
        title="다른 창"
        actions={null}
      />
      <CollectionItemMemo
        item={item}
        draft={draft}
        onDraftChange={setDraft}
        consentWithdrawn={withdrawn}
        onConsentRequired={onConsentRequired}
        onNotify={onNotify}
        onLeave={onLeave}
      />
    </>
  );
}

function Screen({ client, mode, ...detail }: DetailProps) {
  return (
    <QueryClientProvider client={client}>
      <Activity mode={mode}>
        <Detail {...detail} />
      </Activity>
    </QueryClientProvider>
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
  const props = { client: makeQueryClient(), item, withdrawn };
  const view = render(<Screen {...props} mode="visible" />);
  return {
    client: props.client,
    field: screen.getByRole('textbox', { name: '메모' }),
    /** 다른 화면에 갔다가(hidden) 돌아온다(visible) */
    move: (mode: DetailProps['mode']) =>
      view.rerender(<Screen {...props} mode={mode} />),
  };
}

const button = (name: string) => screen.getByRole('button', { name });
const queryButton = (name: string) => screen.queryByRole('button', { name });

const notified = () => waitFor(() => expect(onNotify).toHaveBeenCalledOnce());
/** 되돌리기는 늦게 끝난다 — 그 뒤에 뜨는 것까지 보도록 한 틱 넘긴다 */
const settle = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, 20)));
/** 손가락으로 누른다 — 쓰던 칸을 벗어나는 것과 누르는 것이 사이 없이 이어진다 */
const tap = (element: Element) =>
  userEvent.setup({ delay: null }).click(element);

describe('CollectionItemMemo', () => {
  it('칸을 누르면 [취소] · [저장]이 나오고 [삭제]가 숨고, [저장]을 눌러야 보낸다', async () => {
    succeed();
    const { field } = renderMemo();
    expect(button('메모 삭제')).toBeVisible();

    await userEvent.type(field, ' 두 군데');
    expect(queryButton('메모 삭제')).not.toBeInTheDocument();
    await userEvent.click(document.body);
    expect(updateMemo).not.toHaveBeenCalled();

    await userEvent.click(button('저장'));
    expect(updateMemo).toHaveBeenCalledExactlyOnceWith(
      7,
      '주말에 갈 곳 두 군데',
    );
    await notified();
    expect(onNotify).toHaveBeenCalledWith({
      message: '메모를 저장했어요.',
      status: 'positive',
      undo: null,
    });
    expect(queryButton('저장')).not.toBeInTheDocument();
  });

  it('고친 것 없이 칸을 벗어나면 쓰기를 끝낸다', async () => {
    const { field } = renderMemo();

    await userEvent.click(field);
    expect(button('저장')).toBeVisible();
    await userEvent.click(document.body);

    expect(queryButton('저장')).not.toBeInTheDocument();
  });

  it('칸만 누르고 떠났다 돌아오면 쓰기가 끝나 있다', async () => {
    const { field, move } = renderMemo();
    await userEvent.click(field);

    move('hidden');
    move('visible');

    expect(queryButton('저장')).not.toBeInTheDocument();
    expect(button('메모 삭제')).toBeVisible();
  });

  it('글자를 고치지 않아도 [저장]을 누르면 보내고, 끝날 때까지 저장 중으로 보인다', async () => {
    const saving = Promise.withResolvers<UpdateItemMemoResult>();
    updateMemo.mockReturnValue(saving.promise);
    await userEvent.click(renderMemo().field);

    await userEvent.click(button('저장'));

    expect(updateMemo).toHaveBeenCalledExactlyOnceWith(7, '주말에 갈 곳');
    expect(button('저장 중')).toBeDisabled();
    saving.resolve({ memo: '주말에 갈 곳', classification: 'NONE' });
    await notified();
    expect(queryButton('저장 중')).not.toBeInTheDocument();
  });

  it('[저장]을 누르는 동안 칸에서 포커스가 빠지지 않는다 — 사파리는 옮겨 간 곳을 몰라 쓰기가 끝난 것으로 본다', async () => {
    const { field } = renderMemo();
    await userEvent.click(field);

    await userEvent.pointer({ keys: '[MouseLeft>]', target: button('저장') });

    expect(field).toHaveFocus();
  });

  it('[저장]을 누르면 키보드를 내린다', async () => {
    updateMemo.mockReturnValue(new Promise(() => {}));
    const { field } = renderMemo();
    await userEvent.type(field, ' 두 군데');

    await userEvent.click(button('저장'));

    expect(field).not.toHaveFocus();
  });

  it('메모가 없는데 빈 채로 [저장]을 누르면 보내지 않고 쓰기를 끝낸다', async () => {
    await userEvent.type(renderMemo({ memo: null }).field, '  ');
    await userEvent.click(button('저장'));

    expect(updateMemo).not.toHaveBeenCalled();
    expect(queryButton('저장')).not.toBeInTheDocument();
  });

  it('[취소]를 누르면 저장된 메모로 돌아간다', async () => {
    const { field } = renderMemo();

    await userEvent.type(field, ' 두 군데');
    await userEvent.click(button('취소'));

    expect(field).toHaveValue('주말에 갈 곳');
    expect(updateMemo).not.toHaveBeenCalled();
  });

  it('비우고 저장하면 지운 것과 같다', async () => {
    succeed();
    const { field } = renderMemo();

    await userEvent.clear(field);
    await userEvent.click(button('저장'));

    expect(updateMemo).toHaveBeenCalledExactlyOnceWith(7, null);
    await notified();
    expect(onNotify).toHaveBeenCalledWith(
      expect.objectContaining({ message: '메모를 삭제했어요.' }),
    );
  });

  it('[삭제]는 확인 창 없이 지우고, [실행취소]는 지우기 전 메모로 다시 보낸다', async () => {
    succeed();
    renderMemo();

    await userEvent.click(button('메모 삭제'));
    expect(updateMemo).toHaveBeenLastCalledWith(7, null);
    await notified();

    const [[toast]] = onNotify.mock.calls;
    if (toast === undefined || toast.undo === null)
      throw new Error('실행취소가 없다');
    toast.undo();
    await waitFor(() =>
      expect(updateMemo).toHaveBeenLastCalledWith(7, '주말에 갈 곳'),
    );
  });

  it('저장에 실패하면 알리고 쓴 글을 그대로 두고, 토스트가 가리지 않게 칸을 올린다', async () => {
    fail(500);
    const { field } = renderMemo();

    await userEvent.type(field, ' 두 군데');
    await userEvent.click(button('저장'));

    await notified();
    expect(onNotify).toHaveBeenCalledWith(
      expect.objectContaining({ message: '메모를 저장하지 못했어요.' }),
    );
    expect(field).toHaveValue('주말에 갈 곳 두 군데');
    expect(button('저장')).toBeEnabled();
    expect(scrollIntoView).toHaveBeenCalledOnce();
  });

  it('없는 저장물(404)은 실패로 알리지 않는다 — 상세가 정리하고 돌아간다', async () => {
    fail(404, 'ITEM_NOT_FOUND');

    await userEvent.type(renderMemo().field, ' 두 군데');
    await userEvent.click(button('저장'));

    await waitFor(() => expect(button('저장')).toBeEnabled());
    expect(onNotify).not.toHaveBeenCalled();
  });

  it('쓰다가 200자에 닿으면 칸 아래에 알리고 보이게 올린다. [저장]은 켜 둔다', async () => {
    const { field } = renderMemo({ memo: '가'.repeat(199) });
    await userEvent.click(field);
    expect(field).not.toHaveAccessibleDescription();
    expect(scrollIntoView).not.toHaveBeenCalled();

    await userEvent.type(field, '나');

    expect(field).toHaveAccessibleDescription(
      '메모는 200자까지 입력할 수 있어요.',
    );
    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect(button('저장')).toBeEnabled();
  });
});

describe('저장하지 않고 나가기', () => {
  const askDialog = () =>
    screen.findByRole('dialog', { name: '메모를 저장하지 않고 나갈까요?' });
  const queryAsk = () =>
    screen.queryByRole('dialog', { name: '메모를 저장하지 않고 나갈까요?' });
  const atList = () =>
    waitFor(() => expect(window.location.pathname).toBe('/collection/all'));

  it('고친 채 뒤로 가면 상세에 남아 묻고, [계속 쓰기] 뒤에도 다시 묻는다', async () => {
    const { field } = renderMemo();
    await userEvent.type(field, ' 두 군데');

    window.history.back();
    await askDialog();
    expect(window.location.pathname).toBe('/collection/items/7');

    await userEvent.click(button('계속 쓰기'));
    expect(queryAsk()).not.toBeInTheDocument();
    expect(field).toHaveValue('주말에 갈 곳 두 군데');

    window.history.back();
    await askDialog();
    expect(onLeave).not.toHaveBeenCalled();
  });

  it('[나가기]를 누르면 쓰던 글을 버리고 한 번만 나간다', async () => {
    const { field } = renderMemo();
    await userEvent.type(field, ' 두 군데');
    window.history.back();
    await askDialog();

    await userEvent.click(button('나가기'));

    await waitFor(() => expect(onLeave).toHaveBeenCalledOnce());
    // 쥔 칸만 걷고 그 칸으로 되돌아오지 않는다 — 목록으로 가는 것은 `onLeave` 가 한다
    await settle();
    expect(window.history.state).toBeNull();
    expect(window.location.pathname).toBe('/collection/items/7');
    expect(field).toHaveValue('주말에 갈 곳');
    expect(queryAsk()).not.toBeInTheDocument();
  });

  it('아이폰에서 한글을 써도 묻지 않고, 뒤로 가면 묻는다', async () => {
    const { field } = renderMemo({ memo: null });
    await userEvent.click(field);

    // 아이폰 키보드는 "ㅎ" 에 "ㅏ" 를 이으면 ㅎ 을 지우고 "하" 를 넣는다. 입력은 하나씩 따로 온다
    for (const value of ['ㅎ', '', '하']) {
      fireEvent.change(field, { target: { value } });
      await Promise.resolve();
    }
    await settle();
    expect(queryAsk()).not.toBeInTheDocument();

    window.history.back();
    await askDialog();
    expect(field).toHaveValue('하');
  });

  it('쓴 글을 다 지우고 뒤로 가면 묻지 않고 한 번에 나간다', async () => {
    await userEvent.type(renderMemo().field, '!{Backspace}');

    await tap(document.body);
    window.history.back();

    await waitFor(() => expect(onLeave).toHaveBeenCalledOnce());
    await settle();
    expect(onLeave).toHaveBeenCalledOnce();
    expect(queryAsk()).not.toBeInTheDocument();
  });

  it('쓴 글을 다 지우고 연 창은 그대로 열려 있고, 닫으면 쥔 칸이 남지 않는다', async () => {
    await userEvent.type(renderMemo().field, '!{Backspace}');

    await tap(button('다른 창 열기'));
    await settle();
    const other = screen.getByRole('dialog', { name: '다른 창' });

    window.history.back();
    await waitFor(() => expect(other).not.toHaveAttribute('open'));
    await waitFor(() => expect(window.history.state).toBeNull());
    expect(window.location.pathname).toBe('/collection/items/7');
  });

  it('고친 것이 없으면 묻지 않고 뒤로 간다', async () => {
    await userEvent.click(renderMemo().field);

    window.history.back();

    await atList();
    expect(queryAsk()).not.toBeInTheDocument();
  });

  it('저장한 뒤에는 묻지 않고 뒤로 간다', async () => {
    succeed();
    await userEvent.type(renderMemo().field, ' 두 군데');
    await userEvent.click(button('저장'));
    // 쥔 칸은 스스로 걷힌다
    await waitFor(() => expect(window.history.state).toBeNull());

    window.history.back();

    await atList();
    expect(queryAsk()).not.toBeInTheDocument();
  });

  it('저장하는 동안에는 묻지 않고 한 번만 나가고, 그사이 실패하면 쓴 글을 남기고 알린다', async () => {
    const saving = Promise.withResolvers<UpdateItemMemoResult>();
    updateMemo.mockReturnValue(saving.promise);
    const { field, move } = renderMemo();
    await userEvent.type(field, ' 두 군데');
    await userEvent.click(button('저장'));

    window.history.back();
    await waitFor(() => expect(onLeave).toHaveBeenCalledOnce());
    expect(queryAsk()).not.toBeInTheDocument();
    move('hidden');
    saving.reject(memoError(500));

    await notified();
    expect(onNotify).toHaveBeenCalledWith(
      expect.objectContaining({ message: '메모를 저장하지 못했어요.' }),
    );
    move('visible');
    expect(field).toHaveValue('주말에 갈 곳 두 군데');
    expect(button('저장')).toBeEnabled();
  });

  it('저장하자마자 실패해도 묻지 않고, 다음 뒤로 가기에 묻는다', async () => {
    fail(500);
    await userEvent.type(renderMemo().field, ' 두 군데');

    await userEvent.click(button('저장'));
    await notified();
    // 물을 칸을 걷었다 다시 쌓지 않는다 — 늦게 온 되돌리기를 뒤로 가기로 알지 않게
    expect(window.history.state).not.toBeNull();
    expect(queryAsk()).not.toBeInTheDocument();

    window.history.back();
    await askDialog();
  });

  it('위에 열린 창을 뒤로 닫을 때는 묻지 않고, 그다음 뒤로 가기에 묻는다', async () => {
    await userEvent.type(renderMemo().field, ' 두 군데');
    await userEvent.click(button('다른 창 열기'));
    const other = screen.getByRole('dialog', { name: '다른 창' });

    window.history.back();
    await waitFor(() => expect(other).not.toHaveAttribute('open'));
    // 물을 칸으로 되돌아온다
    await waitFor(() => expect(window.history.state).not.toBeNull());
    expect(queryAsk()).not.toBeInTheDocument();

    window.history.back();
    await askDialog();
  });

  it('저장물을 지우면 묻지 않고 앞 화면으로 돌아간다', async () => {
    const { client, field } = renderMemo();
    await userEvent.type(field, ' 두 군데');

    await act(() =>
      client
        .getMutationCache()
        .build(client, {
          mutationKey: deleteMutationKey(7),
          mutationFn: async () => null,
        })
        .execute(undefined),
    );
    await waitFor(() => expect(window.history.state).toBeNull());
    window.history.back();

    await atList();
    expect(queryAsk()).not.toBeInTheDocument();
  });

  it('물을 칸을 걷을 때 스크롤을 되돌리지 않고, 걷은 뒤에는 도로 켠다', async () => {
    const { field } = renderMemo();
    await userEvent.type(field, ' 두 군데');
    expect(window.history.scrollRestoration).toBe('manual');

    await userEvent.click(button('취소'));

    await waitFor(() => expect(window.history.scrollRestoration).toBe('auto'));
  });
});

describe('아이폰 앱에서 왼쪽 끝 밀기', () => {
  /** 왼쪽 끝에 손가락을 댄다. 화면이 밀기를 막았는지 돌려준다 */
  const isSwipeBlocked = () => {
    const event = new Event('touchstart', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'touches', { value: [{ clientX: 4 }] });
    document.body.dispatchEvent(event);
    return event.defaultPrevented;
  };

  beforeEach(() => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(
      `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${toAppUserAgent('1.1.0')}`,
    );
  });

  it('고치기 전에는 밀리고, 고치면 다 지워도 쓰기를 끝낼 때까지 막는다', async () => {
    const { field } = renderMemo();
    await userEvent.click(field);
    expect(isSwipeBlocked()).toBe(false);

    await userEvent.type(field, '!');
    expect(isSwipeBlocked()).toBe(true);
    await userEvent.type(field, '{Backspace}');
    expect(isSwipeBlocked()).toBe(true);

    await userEvent.click(button('취소'));
    await waitFor(() => expect(isSwipeBlocked()).toBe(false));
  });

  it('저장하면 다시 밀린다', async () => {
    succeed();
    await userEvent.type(renderMemo().field, ' 두 군데');
    expect(isSwipeBlocked()).toBe(true);

    await userEvent.click(button('저장'));
    await notified();
    await waitFor(() => expect(isSwipeBlocked()).toBe(false));
  });
});

describe('동의를 철회한 동안', () => {
  it('읽기만 되고, 칸이나 [삭제]를 누르면 보내지 않고 안내 창을 띄운다', async () => {
    const { field } = renderMemo({}, true);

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
    const { field } = renderMemo({}, true);

    // 들어오기만 해서는 띄우지 않는다 — 창을 닫으면 포커스가 칸으로 돌아와 다시 열린다
    field.focus();
    expect(onConsentRequired).not.toHaveBeenCalled();
    await userEvent.keyboard('a');

    expect(field).not.toHaveFocus();
    expect(onConsentRequired).toHaveBeenCalledOnce();
  });

  it('모르고 보낸 저장이 동의 403 으로 막히면 실패 알림 대신 안내 창을 띄운다', async () => {
    fail(403, 'AUTH_TERMS_AGREEMENT_REQUIRED');

    await userEvent.type(renderMemo().field, ' 두 군데');
    await userEvent.click(button('저장'));

    await waitFor(() => expect(onConsentRequired).toHaveBeenCalledOnce());
    expect(onNotify).not.toHaveBeenCalled();
  });
});
