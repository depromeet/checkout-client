import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { LoadingIndicator } from '@/components/loading-indicator/LoadingIndicator';

const meta = {
  title: '컴포넌트/LoadingIndicator',
  component: LoadingIndicator,
} satisfies Meta<typeof LoadingIndicator>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 가져오기 카드 · 버튼 (Import Card `Loading Indicator` 14) */
export const Small: Story = { args: { size: 14 } };

/** 저장물 상세 임베드 불러오는 중 (시안 2982:44035, 24) */
export const Medium: Story = { args: { size: 24 } };
