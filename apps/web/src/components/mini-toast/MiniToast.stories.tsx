import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { MiniToast } from '@/components/mini-toast/MiniToast';

// 글자는 시안 그대로 — "500자까지 입력할 수 있어요"
const meta = {
  title: '컴포넌트/Mini Toast',
  component: MiniToast,
  args: { children: '500자까지 입력할 수 있어요' },
} satisfies Meta<typeof MiniToast>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 Style=Dark */
export const Dark: Story = {
  args: { variant: 'dark' },
};

/** 시안 Style=Light */
export const Light: Story = {
  args: { variant: 'light' },
};

/** 시안 Style=Info — 입력 한도 등 안내 */
export const Info: Story = {
  args: { variant: 'info' },
};
