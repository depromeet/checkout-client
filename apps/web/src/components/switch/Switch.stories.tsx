import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Switch } from '@/components/switch/Switch';

// 시안 Switch 에는 글자가 없다 — 스토리의 이름은 화면 낭독기용으로 세트 이름을 쓴다
const meta = {
  title: '컴포넌트/Switch',
  component: Switch,
  args: { 'aria-label': 'Switch' },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 Size=Medium, Checked=Off, State=Default */
export const MediumOff: Story = {
  args: { size: 'medium' },
};

/** 시안 Size=Medium, Checked=Off, State=Disabled */
export const MediumOffDisabled: Story = {
  args: { size: 'medium', disabled: true },
};

/** 시안 Size=Medium, Checked=On, State=Default */
export const MediumOn: Story = {
  args: { size: 'medium', defaultChecked: true },
};

/** 시안 Size=Medium, Checked=On, State=Disabled */
export const MediumOnDisabled: Story = {
  args: { size: 'medium', defaultChecked: true, disabled: true },
};

/** 시안 Size=Small, Checked=Off, State=Default */
export const SmallOff: Story = {
  args: { size: 'small' },
};

/** 시안 Size=Small, Checked=Off, State=Disabled */
export const SmallOffDisabled: Story = {
  args: { size: 'small', disabled: true },
};

/** 시안 Size=Small, Checked=On, State=Default */
export const SmallOn: Story = {
  args: { size: 'small', defaultChecked: true },
};

/** 시안 Size=Small, Checked=On, State=Disabled */
export const SmallOnDisabled: Story = {
  args: { size: 'small', defaultChecked: true, disabled: true },
};
