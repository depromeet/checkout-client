import type { Decorator, Meta, StoryObj } from '@storybook/nextjs-vite';

import { IconButton } from '@/components/icon-button/IconButton';
import { PlaceholderIcon } from '@/components/icons/PlaceholderIcon';

const meta = {
  title: '컴포넌트/Icon Button',
  component: IconButton,
  // 시안 아이콘은 `Icon/Placeholder` — 이름은 시안에 없어 세트 이름을 쓴다
  args: { icon: PlaceholderIcon, 'aria-label': '아이콘 버튼' },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 설명 "White는 회색 바탕 위에서 사용" — 바탕 `color/bg-page` */
const onPageBackground: Decorator = (Story) => (
  <div className="bg-bg-page p-16">
    <Story />
  </div>
);

/** 시안 Size=Large, Type=Solid */
export const LargeSolid: Story = {
  args: { size: 'large', variant: 'solid' },
};

/** 시안 Size=Large, Type=Tonal */
export const LargeTonal: Story = {
  args: { size: 'large', variant: 'tonal' },
};

/** 시안 Size=Large, Type=Outlined */
export const LargeOutlined: Story = {
  args: { size: 'large', variant: 'outlined' },
};

/** 시안 Size=Large, Type=White */
export const LargeWhite: Story = {
  args: { size: 'large', variant: 'white' },
  decorators: [onPageBackground],
};

/** 시안 Size=Large, Type=Ghost */
export const LargeGhost: Story = {
  args: { size: 'large', variant: 'ghost' },
};

/** 시안 Size=Medium, Type=Solid */
export const MediumSolid: Story = {
  args: { size: 'medium', variant: 'solid' },
};

/** 시안 Size=Medium, Type=Tonal */
export const MediumTonal: Story = {
  args: { size: 'medium', variant: 'tonal' },
};

/** 시안 Size=Medium, Type=Outlined */
export const MediumOutlined: Story = {
  args: { size: 'medium', variant: 'outlined' },
};

/** 시안 Size=Medium, Type=White */
export const MediumWhite: Story = {
  args: { size: 'medium', variant: 'white' },
  decorators: [onPageBackground],
};

/** 시안 Size=Medium, Type=Ghost */
export const MediumGhost: Story = {
  args: { size: 'medium', variant: 'ghost' },
};

/** 시안 Size=Small, Type=Solid */
export const SmallSolid: Story = {
  args: { size: 'small', variant: 'solid' },
};

/** 시안 Size=Small, Type=Tonal */
export const SmallTonal: Story = {
  args: { size: 'small', variant: 'tonal' },
};

/** 시안 Size=Small, Type=Outlined */
export const SmallOutlined: Story = {
  args: { size: 'small', variant: 'outlined' },
};

/** 시안 Size=Small, Type=White */
export const SmallWhite: Story = {
  args: { size: 'small', variant: 'white' },
  decorators: [onPageBackground],
};

/** 시안 Size=Small, Type=Ghost */
export const SmallGhost: Story = {
  args: { size: 'small', variant: 'ghost' },
};

/** 시안 State=Disabled — Solid · Tonal · White 는 바탕이 `color/disabled-bg` 로 바뀐다 */
export const SolidDisabled: Story = {
  args: { size: 'large', variant: 'solid', disabled: true },
};

export const TonalDisabled: Story = {
  args: { size: 'large', variant: 'tonal', disabled: true },
};

/** 시안 State=Disabled — Outlined 는 테두리를 남기고 아이콘만 `color/disabled-fg` */
export const OutlinedDisabled: Story = {
  args: { size: 'large', variant: 'outlined', disabled: true },
};

export const WhiteDisabled: Story = {
  args: { size: 'large', variant: 'white', disabled: true },
  decorators: [onPageBackground],
};

export const GhostDisabled: Story = {
  args: { size: 'large', variant: 'ghost', disabled: true },
};

/**
 * On Brand — 브랜드색 바탕 위에서는 Solid 가 흰 바탕 · 오렌지 아이콘, 원형이 된다.
 * 바탕은 `bg-primary-500` — `data-tone` 을 건 요소 안에서는 `color/primary` 가 흰색으로 바뀐다
 */
export const SolidOnBrand: Story = {
  args: { size: 'large', variant: 'solid' },
  decorators: [
    (Story) => (
      <div data-tone="on-brand" className="bg-primary-500 p-16">
        <Story />
      </div>
    ),
  ],
};
