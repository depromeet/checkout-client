import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { MenuItem } from '@/components/menu/MenuItem';

const meta = {
  title: '컴포넌트/Menu Item',
  component: MenuItem,
  args: { children: '메뉴 항목' },
  // 시안 칸 폭 200
  decorators: [
    (Story) => (
      <div style={{ width: 200 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MenuItem>;

export default meta;
type Story = StoryObj<typeof meta>;

// State=Pressed 는 누르는 동안의 브라우저 상태(`active:`)라 스토리로 두지 않는다

/** 시안 Type=Default, State=Default */
export const DefaultDefault: Story = {
  args: { variant: 'default' },
};

/** 시안 Type=Default, State=Selected */
export const DefaultSelected: Story = {
  args: { variant: 'default', 'aria-checked': true },
};

/** 시안 Type=Default, State=Disabled */
export const DefaultDisabled: Story = {
  args: { variant: 'default', disabled: true },
};

/** 시안 Type=Destructive, State=Default */
export const DestructiveDefault: Story = {
  args: { variant: 'destructive' },
};

/** 시안 Type=Destructive, State=Selected */
export const DestructiveSelected: Story = {
  args: { variant: 'destructive', 'aria-checked': true },
};

/** 시안 Type=Destructive, State=Disabled */
export const DestructiveDisabled: Story = {
  args: { variant: 'destructive', disabled: true },
};
