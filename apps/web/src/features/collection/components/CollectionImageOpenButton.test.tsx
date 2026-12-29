// 잡으려는 실패: 이미지를 불러오지 못했는데 빈 검은 화면을 띄우거나 아무 반응이 없는 것, 기한이 지난 주소를 다시 받지 않아 계속 실패하는 것,
// 열지 못했는데 열었다고 기록하는 것, X 로 닫히지 않는 것(#454)
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionImageOpenButton } from '@/features/collection/components/CollectionImageOpenButton';
import { makeQueryClient } from '@/lib/query/get-query-client';

const IMAGE_URL = 'https://example.com/image.jpg';

// jsdom 은 이미지를 받지 않고 dialog 의 showModal · close 가 없다 — 받은 결과와 open 속성만 흉내로 채운다
function stubImage(result: 'load' | 'error') {
  vi.stubGlobal(
    'Image',
    class {
      naturalWidth = 1200;
      naturalHeight = 800;
      onload = () => undefined;
      onerror = () => undefined;
      set src(_: string) {
        queueMicrotask(() =>
          result === 'load' ? this.onload() : this.onerror(),
        );
      }
    },
  );
}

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
afterEach(() => vi.unstubAllGlobals());

function renderButton() {
  const client = makeQueryClient();
  const detailKey = collectionQueries.detail(7).queryKey;
  // 상세를 쓰는 화면이 없어 실제로 부르지는 않는다
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const onOpen = vi.fn();
  const onNotify = vi.fn();
  render(
    <QueryClientProvider client={client}>
      <CollectionImageOpenButton
        itemId={7}
        url={IMAGE_URL}
        title="바바 레시피"
        onOpen={onOpen}
        onNotify={onNotify}
      />
    </QueryClientProvider>,
  );
  return { invalidate, detailKey, onOpen, onNotify };
}

describe('CollectionImageOpenButton', () => {
  it('이미지를 불러온 뒤 크게 열고 기록하고, X 로 닫는다', async () => {
    stubImage('load');
    const { onOpen, onNotify } = renderButton();

    await userEvent.click(screen.getByRole('button', { name: '크게 보기' }));

    const viewer = await screen.findByRole('dialog', {
      name: '이미지 크게 보기',
    });
    expect(screen.getByRole('img', { name: '바바 레시피' })).toHaveAttribute(
      'src',
      IMAGE_URL,
    );
    expect(onOpen).toHaveBeenCalledOnce();
    expect(onNotify).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: '닫기' }));
    await waitFor(() => expect(viewer).not.toHaveAttribute('open'));
  });

  it('불러오지 못하면 열지 않고 토스트로 알리고, 새 주소를 받게 상세를 다시 받는다', async () => {
    stubImage('error');
    const { invalidate, detailKey, onOpen, onNotify } = renderButton();

    await userEvent.click(screen.getByRole('button', { name: '크게 보기' }));

    await waitFor(() =>
      expect(onNotify).toHaveBeenCalledWith({
        message: '이미지를 불러오지 못했어요.',
        status: 'negative',
        undo: null,
      }),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onOpen).not.toHaveBeenCalled();
    expect(invalidate).toHaveBeenCalledWith({ queryKey: detailKey });
  });
});
