import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { BadgeCount } from '@/components/badge-count/BadgeCount';

const meta = {
  title: '컴포넌트/Badge Count',
  component: BadgeCount,
} satisfies Meta<typeof BadgeCount>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 Type=Number, Size=Small */
export const NumberSmall: Story = {
  args: { variant: 'number', size: 'small', children: 9 },
};

/** 시안 Type=Number, Size=Medium */
export const NumberMedium: Story = {
  args: { variant: 'number', size: 'medium', children: 9 },
};

/** 시안 Type=Number, Size=Large */
export const NumberLarge: Story = {
  args: { variant: 'number', size: 'large', children: 9 },
};

/** 시안 Type=Dot, Size=Small */
export const DotSmall: Story = {
  args: { variant: 'dot', size: 'small' },
};

/** 시안 Type=Dot, Size=Medium */
export const DotMedium: Story = {
  args: { variant: 'dot', size: 'medium' },
};

/** 시안 Type=Dot, Size=Large */
export const DotLarge: Story = {
  args: { variant: 'dot', size: 'large' },
};
