// 잡으려는 실패: 밀거나 점 · [다음]을 눌러도 단계가 넘어가지 않는 것, 지금 단계가 점 · 읽어 주는 글과 어긋나는 것,
// 마지막 단계 버튼이 [다음]으로 남는 것, 안 보이는 단계가 화면 낭독기에 읽히는 것,
// 그림을 조금 끌다 놓았는데 클릭으로 읽혀 단계가 넘어가는 것
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';

import { ExportFileProvider } from '@/features/bulk-import/components/ExportFileProvider';
import { GuideSteps } from '@/features/bulk-import/components/GuideSteps';
import { NOTION_GUIDE } from '@/features/bulk-import/guides';

// jsdom 에는 Next 라우터가 없다
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));

// jsdom 은 포인터 붙잡기가 없다
beforeEach(() => {
  HTMLElement.prototype.setPointerCapture = vi.fn();
});

function expectStep(step: number) {
  expect(screen.getByRole('button', { name: `${step}단계` })).toHaveAttribute(
    'aria-current',
    'step',
  );
  expect(
    screen.getByText(
      `3단계 중 ${step}단계, ${NOTION_GUIDE.steps[step - 1].title}`,
    ),
  ).toBeInTheDocument();
  // 보이는 단계만 inert 가 아니다
  const items = screen.getAllByRole('listitem', { hidden: true });
  expect(items.map((item) => !item.hasAttribute('inert'))).toEqual(
    [1, 2, 3].map((order) => order === step),
  );
}

it('[다음]으로 넘기고 마지막 단계에서는 [파일 올리기]가 된다', async () => {
  render(<GuideSteps guide={NOTION_GUIDE} source="NOTION" />, {
    wrapper: ExportFileProvider,
  });
  expectStep(1);
  await userEvent.click(screen.getByRole('button', { name: '다음' }));
  expectStep(2);
  await userEvent.click(screen.getByRole('button', { name: '다음' }));
  expectStep(3);
  expect(
    screen.getByRole('button', { name: '파일 올리기' }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: '다음' }),
  ).not.toBeInTheDocument();
});

it('점을 누르면 그 단계로 간다', async () => {
  render(<GuideSteps guide={NOTION_GUIDE} source="NOTION" />, {
    wrapper: ExportFileProvider,
  });
  await userEvent.click(screen.getByRole('button', { name: '3단계' }));
  expectStep(3);
});

it('옆으로 밀면 앞뒤로 넘어간다', () => {
  render(<GuideSteps guide={NOTION_GUIDE} source="NOTION" />, {
    wrapper: ExportFileProvider,
  });
  const first = screen.getByRole('heading', { name: '내보내기 열기' });
  fireEvent.pointerDown(first, { clientX: 220 });
  fireEvent.pointerUp(first, { clientX: 100 });
  expectStep(2);

  const second = screen.getByRole('heading', {
    name: 'Markdown & CSV로 내보내기',
  });
  fireEvent.pointerDown(second, { clientX: 100 });
  fireEvent.pointerUp(second, { clientX: 220 });
  expectStep(1);
});

it('그림의 오른쪽을 누르면 다음, 왼쪽을 누르면 이전 단계로 간다', async () => {
  render(<GuideSteps guide={NOTION_GUIDE} source="NOTION" />, {
    wrapper: ExportFileProvider,
  });
  // 첫 단계에는 이전이, 마지막 단계에는 다음이 없다
  expect(
    screen.queryByRole('button', { name: '이전 단계' }),
  ).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: '다음 단계' }));
  expectStep(2);
  await userEvent.click(screen.getByRole('button', { name: '다음 단계' }));
  expectStep(3);
  expect(
    screen.queryByRole('button', { name: '다음 단계' }),
  ).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: '이전 단계' }));
  expectStep(2);
});

it('조금 끌다 놓으면 뒤이어 클릭이 와도 그대로 있는다', () => {
  render(<GuideSteps guide={NOTION_GUIDE} source="NOTION" />, {
    wrapper: ExportFileProvider,
  });
  const next = screen.getByRole('button', { name: '다음 단계' });
  fireEvent.pointerDown(next, { clientX: 220 });
  fireEvent.pointerMove(next, { clientX: 200 });
  fireEvent.pointerUp(next, { clientX: 200 });
  fireEvent.click(next);
  expectStep(1);
});
