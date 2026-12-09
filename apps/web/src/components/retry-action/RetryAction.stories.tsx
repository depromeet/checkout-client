import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { RetryAction } from '@/components/retry-action/RetryAction';

const meta = {
  title: '컴포넌트/Retry Action',
  component: RetryAction,
  decorators: [
    (Story) => (
      <div className="flex w-[335px] flex-col">
        <Story />
      </div>
    ),
  ],
  args: {
    children: '다시 정리하기',
    remaining: '오늘 4회 남음',
    onClick: fn(),
  },
} satisfies Meta<typeof RetryAction>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 State=default */
export const Default: Story = {};

/** 시안 State=disabled */
export const Disabled: Story = {
  args: { disabled: true, remaining: '오늘 0회 남음' },
};

/** 시안 State=loading */
export const Loading: Story = {
  args: { disabled: true, 'aria-busy': true, children: '분류 중' },
};
