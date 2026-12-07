import { useState } from 'react';

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { userEvent, within } from 'storybook/test';

import { Search } from '@/components/search/Search';

/** 지우기가 실제로 칸을 비우도록 값을 들고 있는 틀 */
function SearchWithState({ initialValue }: { initialValue: string }) {
  const [value, setValue] = useState(initialValue);
  return (
    <Search
      aria-label="검색"
      placeholder="검색어를 입력해주세요"
      value={value}
      onChange={(event) => setValue(event.target.value)}
      onClear={() => setValue('')}
    />
  );
}

// 글자는 시안 그대로 — 안내 "검색어를 입력해주세요" · 채운 값 "검색어"
const meta = {
  title: '컴포넌트/Search',
  component: SearchWithState,
  args: { initialValue: '' },
  decorators: [
    (Story) => (
      <div className="w-[335px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SearchWithState>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 State=Default */
export const Default: Story = {};

/** 시안 State=Focused — 칸을 눌러 초점을 준다 */
export const Focused: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('searchbox'));
  },
};

/** 시안 State=Filled — 지우기 아이콘이 보인다 */
export const Filled: Story = {
  args: { initialValue: '검색어' },
};
