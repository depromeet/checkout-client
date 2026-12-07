import type { Meta, StoryObj } from '@storybook/nextjs-vite';

/**
 * 시안 `Scrollbar` — 컴포넌트가 아니라 스크롤되는 요소에 거는 `scrollbar` 클래스(`app/globals.css`)다.
 * 썸 길이 64 는 브라우저가 내용 길이로 정해, 이 스토리에서는 두께 · 색 · 끝 모양만 시안과 견준다.
 */
const meta = {
  title: '컴포넌트/Scrollbar',
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const ROWS = Array.from({ length: 12 }, (_, index) => index + 1);

/** 시안 Direction=Vertical */
export const Vertical: Story = {
  render: () => (
    <div className="scrollbar h-[200px] w-[200px] overflow-y-auto bg-bg p-12">
      {ROWS.map((row) => (
        <p key={row} className="typo-body-2-normal-regular text-text-neutral">
          {row}
        </p>
      ))}
    </div>
  ),
};

/** 시안 Direction=Horizontal */
export const Horizontal: Story = {
  render: () => (
    <div className="flex scrollbar w-[200px] gap-12 overflow-x-auto bg-bg p-12">
      {ROWS.map((row) => (
        <p
          key={row}
          className="shrink-0 typo-body-2-normal-regular text-text-neutral"
        >
          {row}
        </p>
      ))}
    </div>
  ),
};
