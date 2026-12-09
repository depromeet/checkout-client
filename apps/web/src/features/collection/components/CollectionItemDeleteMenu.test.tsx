// 잡으려는 실패: ⋯ 메뉴의 '저장물 삭제'가 확인 창을 열지 않는 것, [취소]가 지우는 것,
// 지웠는데 앞 화면으로 돌아가지 않는 것, 보내는 중 · 옮기는 사이 버튼이 다시 눌리는 것,
// 삭제가 실패했는데 창 안에 알리지 않는 것, 이미 없는 저장물(404)을 실패로 알리는 것
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CollectionItemDeleteMenu } from '@/features/collection/components/CollectionItemDeleteMenu';
import { ApiError } from '@/lib/api/api-error';

const replace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
}));

interface DeleteState {
  isPending: boolean;
  isSuccess: boolean;
  error: Error | null;
}

const deleteState: DeleteState = {
  isPending: false,
  isSuccess: false,
  error: null,
};
const deleteItem =
  vi.fn<(variables: undefined, options: { onSuccess: () => void }) => void>();

vi.mock('@/features/collection/collection-queries', () => ({
  useDeleteItem: () => ({ ...deleteState, mutate: deleteItem, reset: vi.fn() }),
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

function apiError(status: number) {
  return new ApiError({
    kind: 'http',
    message: '실패',
    url: '/api/v1/items/7',
    status,
    code: null,
  });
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
});

afterEach(() => {
  Object.assign(deleteState, {
    isPending: false,
    isSuccess: false,
    error: null,
  });
  deleteItem.mockReset();
  replace.mockReset();
});

describe('CollectionItemDeleteMenu', () => {
  it("⋯ 메뉴의 '저장물 삭제'는 메뉴를 닫고 확인 창을 연다", async () => {
    const user = userEvent.setup();
    renderMenu();

    const dialog = await openDialog(user);

    expect(dialog).toHaveAccessibleDescription(
      '삭제하면 컬렉션에서 다시 찾을 수 없어요.',
    );
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('메뉴 밖을 누르면 메뉴가 닫힌다', async () => {
    const user = userEvent.setup();
    renderMenu();

    await user.click(screen.getByRole('button', { name: '더보기' }));
    fireEvent.pointerDown(document.body);

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('[삭제]는 지우고, 끝나면 상세에 들어오기 전 화면으로 돌아간다', async () => {
    deleteItem.mockImplementation((_, { onSuccess }) => onSuccess());
    const user = userEvent.setup();
    renderMenu();

    const dialog = await openDialog(user);
    await user.click(within(dialog).getByRole('button', { name: '삭제' }));

    expect(deleteItem).toHaveBeenCalledOnce();
    expect(replace).toHaveBeenCalledWith(BACK_HREF);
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

  it('실패하면 창 안에 알리고 다시 누를 수 있다', async () => {
    deleteState.error = apiError(500);
    const user = userEvent.setup();
    renderMenu();

    const dialog = await openDialog(user);

    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      '삭제에 실패했어요',
    );
    expect(within(dialog).getByRole('button', { name: '삭제' })).toBeEnabled();
  });

  it('이미 없는 저장물(404)은 실패로 알리지 않는다 — 상세가 없는 저장물로 정리한다', async () => {
    deleteState.error = apiError(404);
    const user = userEvent.setup();
    renderMenu();

    const dialog = await openDialog(user);

    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument();
  });
});
