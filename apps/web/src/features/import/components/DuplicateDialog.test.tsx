// 잡으려는 실패: [보러가기]가 다른 저장물이나 가져오기에서 온 것을 모르는 주소(조회 기록 · 뒤로 가기가 컬렉션 기준)로 가는 것,
// [닫기]를 눌러도 팝업이 닫히지 않는 것, 제목이 없을 때 빈 줄을 보이는 것
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { importCardSchema } from '@/features/import/api/import-card.schema';
import { DuplicateDialog } from '@/features/import/components/DuplicateDialog';

const card = importCardSchema.parse({
  itemId: 41,
  originalUrl: 'https://brunch.co.kr/@example/123',
  title: '작은 습관을 만드는 방법',
  platform: 'OTHER',
  platformName: '브런치',
  chip: 'PENDING',
  failReason: null,
  retryable: false,
  memoNeeded: false,
  reclassifying: false,
  requestedAt: '2026-11-30T03:00:00Z',
  savedAt: '2026-11-30T03:00:00Z',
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

describe('DuplicateDialog', () => {
  it('[보러가기]는 가져오기에서 들어간 기존 저장물 상세로 간다', () => {
    render(<DuplicateDialog item={card} onClose={() => {}} />);

    expect(screen.getByRole('link', { name: '보러가기' })).toHaveAttribute(
      'href',
      '/collection/items/41?from=import',
    );
  });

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
