import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { WarningCircleIcon } from '@/components/icons/WarningCircleIcon';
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

/** 글자 앞 아이콘 — 시안 Chat Input Limit 의 경고 아이콘(`Icon/warning-circle` Fill=True, 크기 · 색은 MiniToast 가 정한다) */
export const WithIcon: Story = {
  args: { variant: 'light', icon: WarningCircleIcon },
};
