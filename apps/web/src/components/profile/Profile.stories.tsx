import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Profile } from '@/components/profile/Profile';

const meta = {
  title: '컴포넌트/Profile',
  component: Profile,
} satisfies Meta<typeof Profile>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 Property 1=Default */
export const Default: Story = {};
