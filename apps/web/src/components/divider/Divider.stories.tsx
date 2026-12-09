import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Divider } from '@/components/divider/Divider';

const meta = {
  title: '컴포넌트/Divider',
  component: Divider,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Divider>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 Variant=Normal, Type=Horizontal — 목록 사이 1px 선 */
export const Normal: Story = { args: { variant: 'normal' } };

/** 시안 Variant=Thick, Type=Horizontal — 구역 사이 8px 띠 */
export const Thick: Story = { args: { variant: 'thick' } };
