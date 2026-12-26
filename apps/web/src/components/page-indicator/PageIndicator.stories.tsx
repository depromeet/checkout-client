import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { PageIndicator } from '@/components/page-indicator/PageIndicator';

const meta = {
  title: '컴포넌트/Page Indicator',
  component: PageIndicator,
  args: { 'aria-label': '1단계' },
} satisfies Meta<typeof PageIndicator>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 Active=True */
export const Active: Story = { args: { 'aria-current': 'step' } };

/** 시안 Active=False */
export const Inactive: Story = {};
