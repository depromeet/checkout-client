import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Checkbox } from '@/components/checkbox/Checkbox';

const meta = {
  title: '컴포넌트/Checkbox',
  component: Checkbox,
  args: { children: '체크박스 레이블' },
} satisfies Meta<typeof Checkbox>;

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

/** 시안 Size=Medium, Checked=Indeterminate, State=Default */
export const MediumIndeterminate: Story = {
  args: { size: 'medium', indeterminate: true },
};

/** 시안 Size=Medium, Checked=Indeterminate, State=Disabled */
export const MediumIndeterminateDisabled: Story = {
  args: { size: 'medium', indeterminate: true, disabled: true },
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

/** 시안 Size=Small, Checked=Indeterminate, State=Default */
export const SmallIndeterminate: Story = {
  args: { size: 'small', indeterminate: true },
};

/** 시안 Size=Small, Checked=Indeterminate, State=Disabled */
export const SmallIndeterminateDisabled: Story = {
  args: { size: 'small', indeterminate: true, disabled: true },
};
