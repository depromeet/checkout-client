// 잡으려는 실패: ⋯ 메뉴의 [저장물 삭제]가 확인 창을 열지 않는 것, [취소]가 지우는 것,
// 지웠는데 앞 화면으로 돌아가지 않거나 창이 쌓은 기록 칸을 남긴 채 돌아가는 것, 앞 기록이 있는데 목록을 바꿔 끼워 기록에 두 번 남기는 것, 보내는 중 · 옮기는 사이 버튼이 다시 눌리는 것,
// 삭제가 실패했는데 창이 남아 토스트를 가리는 것,
// ⋯ 메뉴를 연 채 휴대폰 뒤로 가기를 누르면 메뉴째 앞 화면으로 나가는 것, 메뉴 → 삭제 확인 창에서 뒤로 가기 한 번에 창이 닫히지 않거나 화면까지 나가는 것
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CollectionItemDeleteMenu } from '@/features/collection/components/CollectionItemDeleteMenu';

const back = vi.fn();
const replace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ back, replace }),
}));

/** 이 탭에 같은 사이트의 앞 기록이 있는지 — 브라우저 Navigation API 흉내 */
function stubCanGoBack(canGoBack: boolean) {
  Object.defineProperty(window, 'navigation', {
    value: { canGoBack },
    configurable: true,
  });
}

interface DeleteState {
  isPending: boolean;
  isSuccess: boolean;
}

interface DeleteCallbacks {
  onSuccess: () => void;
  onError: () => void;
}

const deleteState: DeleteState = { isPending: false, isSuccess: false };
const deleteItem =
  vi.fn<(variables: undefined, options: DeleteCallbacks) => void>();

vi.mock('@/features/collection/collection-queries', () => ({
  useDeleteItem: () => ({ ...deleteState, mutate: deleteItem }),
}));

const BACK_HREF = '/collection/unconfirmed';

function renderMenu() {
  return render(<CollectionItemDeleteMenu itemId={7} backHref={BACK_HREF} />);
}

async function openDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: '더보기' }));
  await user.click(screen.getByRole('menuitem', { name: '저장물 삭제' }));
  return screen.getByRole('dialog', { name: '이 정보를 삭제할까요?' });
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
  // 앞 시험이 남긴 앞으로 가기 칸을 잘라, 지금 칸이 맨 끝이 되게 한다
  window.history.pushState(null, '', '/collection/items/7');
});

/** jsdom 의 history.back() 도 비동기다 — popstate 가 올 때까지 기다린다 */
async function goBack() {
  const popped = new Promise<void>((resolve) => {
    window.addEventListener('popstate', () => resolve(), { once: true });
  });
  window.history.back();
  await act(() => popped);
}

afterEach(() => {
  Object.assign(deleteState, {
    isPending: false,
    isSuccess: false,
    error: null,
  });
  deleteItem.mockReset();
  back.mockReset();
  replace.mockReset();
  Reflect.deleteProperty(window, 'navigation');
});

describe('CollectionItemDeleteMenu', () => {
  it('⋯ 메뉴의 [저장물 삭제]는 메뉴를 닫고 확인 창을 연다', async () => {
    const user = userEvent.setup();
    renderMenu();

    const dialog = await openDialog(user);

    expect(dialog).toHaveAccessibleDescription(
      '삭제하면 컬렉션에서 다시 찾을 수 없어요.',
    );
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('메뉴 밖을 누르면 메뉴가 닫히고, 메뉴가 쌓은 기록 칸을 걷는다', async () => {
    const user = userEvent.setup();
    renderMenu();

    await user.click(screen.getByRole('button', { name: '더보기' }));
    fireEvent.pointerDown(document.body);

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    await vi.waitFor(() =>
      expect(window.history.state).not.toEqual(
        expect.objectContaining({ modalDialog: true }),
      ),
    );
  });

  it('[삭제]는 지우고, 끝나면 뒤로 가서 상세에 들어오기 전 화면으로 돌아간다 — 목록을 바꿔 끼워 기록에 두 번 남기지 않게', async () => {
    stubCanGoBack(true);
    deleteItem.mockImplementation((_, { onSuccess }) => onSuccess());
    const user = userEvent.setup();
    renderMenu();

    const dialog = await openDialog(user);
    await user.click(within(dialog).getByRole('button', { name: '삭제' }));

    expect(deleteItem).toHaveBeenCalledOnce();
    // 창이 쌓은 기록 칸이 걷힌 뒤(비동기 뒤로 가기) 돌아간다
    await vi.waitFor(() => expect(back).toHaveBeenCalledOnce());
    expect(replace).not.toHaveBeenCalled();
    expect(window.history.state).not.toEqual(
      expect.objectContaining({ modalDialog: true }),
    );
  });

  it('앞 기록이 없으면(주소로 바로 들어옴) 지운 뒤 진입 화면으로 바꿔 끼운다', async () => {
    stubCanGoBack(false);
    deleteItem.mockImplementation((_, { onSuccess }) => onSuccess());
    const user = userEvent.setup();
    renderMenu();

    const dialog = await openDialog(user);
    await user.click(within(dialog).getByRole('button', { name: '삭제' }));

    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith(BACK_HREF));
    expect(back).not.toHaveBeenCalled();
  });

  it('[취소]는 지우지 않고 창을 닫는다', async () => {
    const user = userEvent.setup();
    renderMenu();

    const dialog = await openDialog(user);
    await user.click(within(dialog).getByRole('button', { name: '취소' }));

    expect(deleteItem).not.toHaveBeenCalled();
    expect(
      screen.queryByRole('dialog', { name: '이 정보를 삭제할까요?' }),
    ).not.toBeInTheDocument();
  });

  it.each([
    { state: 'pending', patch: { isPending: true } },
    { state: 'success', patch: { isSuccess: true } },
  ])(
    '보내는 중 · 옮기는 사이($state)에는 두 버튼이 잠긴다',
    async ({ patch }) => {
      Object.assign(deleteState, patch);
      const user = userEvent.setup();
      renderMenu();

      const dialog = await openDialog(user);

      for (const name of ['취소', '삭제'])
        expect(within(dialog).getByRole('button', { name })).toBeDisabled();
    },
  );

  it('실패하면 확인 창을 닫는다 — 실패 토스트가 창에 가리지 않게', async () => {
    deleteItem.mockImplementation((_, { onError }) => onError());
    const user = userEvent.setup();
    renderMenu();

    const dialog = await openDialog(user);
    await user.click(within(dialog).getByRole('button', { name: '삭제' }));

    expect(
      screen.queryByRole('dialog', { name: '이 정보를 삭제할까요?' }),
    ).not.toBeInTheDocument();
    expect(back).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  it('메뉴를 연 채 휴대폰 뒤로 가기를 누르면 메뉴만 닫히고 상세에 머문다', async () => {
    const user = userEvent.setup();
    const baseLength = window.history.length;
    renderMenu();

    await user.click(screen.getByRole('button', { name: '더보기' }));
    await goBack();

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(window.location.pathname).toBe('/collection/items/7');
    expect(window.history.length).toBe(baseLength + 1);
    expect(back).not.toHaveBeenCalled();
  });

  it('메뉴 → 삭제 확인 창은 칸을 넘겨받아, 뒤로 가기 한 번에 창만 닫히고 상세에 머문다', async () => {
    const user = userEvent.setup();
    const baseLength = window.history.length;
    renderMenu();

    await openDialog(user);
    // 칸은 메뉴가 쌓은 하나 그대로다
    expect(window.history.length).toBe(baseLength + 1);
    await goBack();

    expect(
      screen.queryByRole('dialog', { name: '이 정보를 삭제할까요?' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(window.location.pathname).toBe('/collection/items/7');
    expect(window.history.state).not.toEqual(
      expect.objectContaining({ modalDialog: true }),
    );
    expect(deleteItem).not.toHaveBeenCalled();
  });
});
