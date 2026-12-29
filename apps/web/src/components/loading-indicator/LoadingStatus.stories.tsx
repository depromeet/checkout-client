import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { LoadingStatus } from '@/components/loading-indicator/LoadingStatus';

const meta = {
  title: '컴포넌트/LoadingStatus',
  component: LoadingStatus,
  // 화면 가운데에 놓이는 모양을 보려고 화면 높이를 준다
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div className="flex min-h-dvh flex-col">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof LoadingStatus>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 회원 화면 첫 접근 · 화면마다의 첫 조회를 받는 중 (#180 · #356) */
export const Default: Story = {};
