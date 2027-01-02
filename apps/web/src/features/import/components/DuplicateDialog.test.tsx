// 잡으려는 실패: [보러가기]가 다른 저장물이나 어디서 왔는지 모르는 주소(조회 기록이 전체 목록 기준)로 가는 것,
// 정리 중인 저장물의 [보러가기]가 상세로 가거나, 정리 실패 · 메모로 분류 중인 저장물이 목록으로 가는 것(옛 기준 `inCollection` 으로 가르는 것),
// [보러가기]가 창이 쌓은 기록 칸을 남긴 채 옮겨 상세에서 뒤로 가기를 두 번 눌러야 하는 것, 수정 키 클릭(새 탭 열기)까지 막고 이 탭을 옮기는 것, [닫기]를 눌러도 팝업이 닫히지 않는 것, 제목이 없을 때 빈 줄을 보이는 것
import { useState } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DuplicateDialog } from '@/features/import/components/DuplicateDialog';
import {
  type ImportCard,
  importCardSchema,
} from '@/lib/api/import-card.schema';

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

const cardFields = {
  itemId: 41,
  originalUrl: 'https://brunch.co.kr/@example/123',
  title: '작은 습관을 만드는 방법',
  platform: 'OTHER',
  platformName: '브런치',
  failReason: null,
  retryable: false,
  memoNeeded: false,
  reclassifying: false,
  requestedAt: '2026-11-30T03:00:00Z',
  savedAt: '2026-11-30T03:00:00Z',
};

/** 정리가 끝난 저장물 — [보러가기]는 상세로 */
const card = importCardSchema.parse({
  ...cardFields,
  chip: null,
  inCollection: true,
});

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
  push.mockReset();
});

interface ClosableDialogProps {
  item: ImportCard;
  onClose: () => void;
}

/** 쓰는 쪽 모양 — 닫으면 창을 그리지 않는다(`SaveLinkForm`). 닫지 않으면 닫기를 막은 창으로 보고 기록 칸이 되돌아온다 */
function ClosableDialog({ item, onClose }: ClosableDialogProps) {
  const [isOpen, setIsOpen] = useState(true);
  if (!isOpen) return null;
  return (
    <DuplicateDialog
      item={item}
      onClose={() => {
        onClose();
        setIsOpen(false);
      }}
    />
  );
}

describe('DuplicateDialog', () => {
  it('[보러가기]는 이미 담은 것 안내에서 왔다고 적은 기존 저장물 상세로 간다', () => {
    render(<DuplicateDialog item={card} onClose={() => {}} />);

    expect(screen.getByRole('link', { name: '보러가기' })).toHaveAttribute(
      'href',
      '/collection/items/41?from=duplicate',
    );
  });

  it('[보러가기]는 창이 쌓은 기록 칸을 걷고 상세로 옮긴다', async () => {
    const onClose = vi.fn();
    render(<ClosableDialog item={card} onClose={onClose} />);

    await userEvent.click(screen.getByRole('link', { name: '보러가기' }));

    await vi.waitFor(() =>
      expect(push).toHaveBeenCalledWith('/collection/items/41?from=duplicate'),
    );
    expect(window.history.state).not.toEqual(
      expect.objectContaining({ modalDialog: true }),
    );
    // 칸이 뒤로 가기로 걷히며 팝업도 닫힌다
    expect(onClose).toHaveBeenCalled();
  });

  it('[보러가기]를 수정 키와 함께 누르면 브라우저에 맡긴다 — 이 탭은 옮기지 않고 창도 그대로다', async () => {
    const onClose = vi.fn();
    render(<DuplicateDialog item={card} onClose={onClose} />);

    const user = userEvent.setup();
    await user.keyboard('{Control>}');
    await user.click(screen.getByRole('link', { name: '보러가기' }));
    await user.keyboard('{/Control}');

    expect(push).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  // `inCollection` 은 일부러 반대로 준다 — 이 값으로 가르면 갈 곳이 뒤바뀐다
  it.each([
    ['정리 전', 'PENDING', false, '/collection/all'],
    ['정리 중', 'PROCESSING', false, '/collection/all'],
    [
      '메모로 분류 중',
      'PROCESSING',
      true,
      '/collection/items/41?from=duplicate',
    ],
    ['정리 실패', 'FAILED', false, '/collection/items/41?from=duplicate'],
  ] as const)(
    '%s인 저장물의 [보러가기]가 갈 곳',
    (_name, chip, reclassifying, href) => {
      const item = importCardSchema.parse({
        ...cardFields,
        chip,
        reclassifying,
        inCollection: href === '/collection/all',
      });
      render(<DuplicateDialog item={item} onClose={() => {}} />);

      expect(screen.getByRole('link', { name: '보러가기' })).toHaveAttribute(
        'href',
        href,
      );
    },
  );

  it('[닫기]를 누르면 닫는다', async () => {
    const onClose = vi.fn();
    render(<DuplicateDialog item={card} onClose={onClose} />);

    await userEvent.click(screen.getByRole('button', { name: '닫기' }));

    expect(onClose).toHaveBeenCalled();
  });

  it('제목이 없으면 링크를 보인다', () => {
    render(
      <DuplicateDialog item={{ ...card, title: null }} onClose={() => {}} />,
    );

    expect(
      screen.getByText('https://brunch.co.kr/@example/123'),
    ).toBeInTheDocument();
  });
});
