import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Button } from '@/components/button/Button';

const meta = {
  title: '컴포넌트/Button',
  component: Button,
  args: { children: '버튼' },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 Size=Large, Type=Primary — 화면 아래 주 버튼(오렌지) */
export const LargePrimary: Story = {
  args: { size: 'large', variant: 'primary' },
};

/** 시안 Size=Large, Type=Action — 검정 */
export const LargeAction: Story = {
  args: { size: 'large', variant: 'action' },
};

/** 시안 Size=Large, Type=Secondary */
export const LargeSecondary: Story = {
  args: { size: 'large', variant: 'secondary' },
};

/** 시안 Size=Large, Type=Outlined */
export const LargeOutlined: Story = {
  args: { size: 'large', variant: 'outlined' },
};

/** 시안 Size=Large, Type=Text */
export const LargeText: Story = {
  args: { size: 'large', variant: 'text' },
};

/** 시안 Size=Large, Type=Negative — 고스트형 빨간 글씨 */
export const LargeNegative: Story = {
  args: { size: 'large', variant: 'negative' },
};

/** 시안 Size=Medium, Type=Primary */
export const MediumPrimary: Story = {
  args: { size: 'medium', variant: 'primary' },
};

/** 시안 Size=Medium, Type=Action */
export const MediumAction: Story = {
  args: { size: 'medium', variant: 'action' },
};

/** 시안 Size=Medium, Type=Secondary */
export const MediumSecondary: Story = {
  args: { size: 'medium', variant: 'secondary' },
};

/** 시안 Size=Medium, Type=Outlined */
export const MediumOutlined: Story = {
  args: { size: 'medium', variant: 'outlined' },
};

/** 시안 Size=Medium, Type=Text */
export const MediumText: Story = {
  args: { size: 'medium', variant: 'text' },
};

/** 시안 Size=Medium, Type=Negative */
export const MediumNegative: Story = {
  args: { size: 'medium', variant: 'negative' },
};

/** 시안 Size=Small, Type=Primary */
export const SmallPrimary: Story = {
  args: { size: 'small', variant: 'primary' },
};

/** 시안 Size=Small, Type=Action */
export const SmallAction: Story = {
  args: { size: 'small', variant: 'action' },
};

/** 시안 Size=Small, Type=Secondary */
export const SmallSecondary: Story = {
  args: { size: 'small', variant: 'secondary' },
};

/** 시안 Size=Small, Type=Outlined */
export const SmallOutlined: Story = {
  args: { size: 'small', variant: 'outlined' },
};

/** 시안 Size=Small, Type=Text */
export const SmallText: Story = {
  args: { size: 'small', variant: 'text' },
};

/** 시안 Size=Small, Type=Negative */
export const SmallNegative: Story = {
  args: { size: 'small', variant: 'negative' },
};

/** 시안 State=Disabled — Primary · Action · Secondary 는 바탕이 `color/disabled-bg` 로 바뀐다 */
export const PrimaryDisabled: Story = {
  args: { size: 'large', variant: 'primary', disabled: true },
};

export const ActionDisabled: Story = {
  args: { size: 'large', variant: 'action', disabled: true },
};

export const SecondaryDisabled: Story = {
  args: { size: 'large', variant: 'secondary', disabled: true },
};

/** 시안 State=Disabled — Outlined 는 테두리를 남기고 글자만 `color/disabled-fg` */
export const OutlinedDisabled: Story = {
  args: { size: 'large', variant: 'outlined', disabled: true },
};

export const TextDisabled: Story = {
  args: { size: 'large', variant: 'text', disabled: true },
};

export const NegativeDisabled: Story = {
  args: { size: 'large', variant: 'negative', disabled: true },
};

/**
 * On Brand — 브랜드색 바탕 위에서는 Primary 가 흰 바탕 · 오렌지 글자, 반경이 둥글어진다.
 * 바탕은 `bg-primary-500` — `data-tone` 을 건 요소 안에서는 `color/primary` 가 흰색으로 바뀐다
 */
export const PrimaryOnBrand: Story = {
  args: { size: 'large', variant: 'primary' },
  decorators: [
    (Story) => (
      <div data-tone="on-brand" className="bg-primary-500 p-16">
        <Story />
      </div>
    ),
  ],
};
