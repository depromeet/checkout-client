import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { TextAction } from '@/components/text-action/TextAction';

const meta = {
  title: '컴포넌트/Text Action',
  component: TextAction,
  args: { children: '다시 정리' },
} satisfies Meta<typeof TextAction>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 Size=S, State=Default — 높이 24 · Caption 1/Bold */
export const Small: Story = {
  args: { size: 'small' },
};

/** 시안 Size=M, State=Default — 높이 22 · Label 1 Reading/Medium */
export const Medium: Story = {
  args: { size: 'medium' },
};

/** 시안 Size=S, State=Disabled */
export const SmallDisabled: Story = {
  args: { size: 'small', disabled: true },
};
