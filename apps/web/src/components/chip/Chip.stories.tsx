import type { Decorator, Meta, StoryObj } from '@storybook/nextjs-vite';

import { Chip } from '@/components/chip/Chip';

const meta = {
  title: '컴포넌트/Chip',
  component: Chip,
  args: { children: '칩' },
} satisfies Meta<typeof Chip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 설명 — White 는 회색 바탕 위에서 쓴다. 바탕 `color/bg-page` */
const onPageBackground: Decorator = (Story) => (
  <div className="bg-bg-page p-16">
    <Story />
  </div>
);

/** 시안 Size=Large, Type=Outlined */
export const LargeOutlined: Story = {
  args: { size: 'large', variant: 'outlined' },
};

/** 시안 Size=Large, Type=Filled */
export const LargeFilled: Story = {
  args: { size: 'large', variant: 'filled' },
};

/** 시안 Size=Large, Type=White */
export const LargeWhite: Story = {
  args: { size: 'large', variant: 'white' },
  decorators: [onPageBackground],
};

/** 시안 Size=Medium, Type=Outlined */
export const MediumOutlined: Story = {
  args: { size: 'medium', variant: 'outlined' },
};

/** 시안 Size=Medium, Type=Filled */
export const MediumFilled: Story = {
  args: { size: 'medium', variant: 'filled' },
};

/** 시안 Size=Medium, Type=White */
export const MediumWhite: Story = {
  args: { size: 'medium', variant: 'white' },
  decorators: [onPageBackground],
};

/** 시안 Size=Small, Type=Outlined */
export const SmallOutlined: Story = {
  args: { size: 'small', variant: 'outlined' },
};

/** 시안 Size=Small, Type=Filled */
export const SmallFilled: Story = {
  args: { size: 'small', variant: 'filled' },
};

/** 시안 Size=Small, Type=White */
export const SmallWhite: Story = {
  args: { size: 'small', variant: 'white' },
  decorators: [onPageBackground],
};

/** 시안 State=Selected — 모든 Type 이 검정(`color/action`)으로 바뀐다 */
export const OutlinedSelected: Story = {
  args: { size: 'large', variant: 'outlined', 'aria-pressed': true },
};

export const FilledSelected: Story = {
  args: { size: 'large', variant: 'filled', 'aria-pressed': true },
};

export const WhiteSelected: Story = {
  args: { size: 'large', variant: 'white', 'aria-pressed': true },
  decorators: [onPageBackground],
};

/** 시안 State=Disabled — Outlined 는 테두리를 남긴다 */
export const OutlinedDisabled: Story = {
  args: { size: 'large', variant: 'outlined', disabled: true },
};

export const FilledDisabled: Story = {
  args: { size: 'large', variant: 'filled', disabled: true },
};

export const WhiteDisabled: Story = {
  args: { size: 'large', variant: 'white', disabled: true },
  decorators: [onPageBackground],
};
