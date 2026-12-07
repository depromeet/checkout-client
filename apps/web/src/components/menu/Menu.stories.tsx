import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Menu } from '@/components/menu/Menu';
import { MenuItem } from '@/components/menu/MenuItem';

const meta = {
  title: '컴포넌트/Menu',
  component: Menu,
  // 떠 있는 판이라 그림자가 보이게 여백을 둔다
  decorators: [
    (Story) => (
      <div className="p-16">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Menu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 Menu — 정렬 셋(최신순 골라짐) + 삭제. 폭 200 은 시안 값을 쓰는 쪽이 준다 */
export const Default: Story = {
  args: {
    'aria-label': '정렬',
    style: { width: 200 },
    children: (
      <>
        <MenuItem variant="default" aria-checked>
          최신순
        </MenuItem>
        <MenuItem variant="default" aria-checked={false}>
          오래된순
        </MenuItem>
        <MenuItem variant="default" aria-checked={false}>
          이름순
        </MenuItem>
        <MenuItem variant="destructive">삭제</MenuItem>
      </>
    ),
  },
};
