import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Badge } from '@/components/badge/Badge';
import { PlaceholderIcon } from '@/components/icons/PlaceholderIcon';

const meta = {
  title: '컴포넌트/Badge',
  component: Badge,
  args: { children: '뱃지' },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 Size=Small, Variant=Solid, Color=Neutral */
export const SmallSolidNeutral: Story = {
  args: { size: 'small', variant: 'solid', color: 'neutral' },
};

/** 시안 Size=Small, Variant=Solid, Color=Primary */
export const SmallSolidPrimary: Story = {
  args: { size: 'small', variant: 'solid', color: 'primary' },
};

/** 시안 Size=Small, Variant=Solid, Color=Secondary */
export const SmallSolidSecondary: Story = {
  args: { size: 'small', variant: 'solid', color: 'secondary' },
};

/** 시안 Size=Small, Variant=Solid, Color=Negative */
export const SmallSolidNegative: Story = {
  args: { size: 'small', variant: 'solid', color: 'negative' },
};

/** 시안 Size=Small, Variant=Tonal, Color=Neutral */
export const SmallTonalNeutral: Story = {
  args: { size: 'small', variant: 'tonal', color: 'neutral' },
};

/** 시안 Size=Small, Variant=Tonal, Color=Primary */
export const SmallTonalPrimary: Story = {
  args: { size: 'small', variant: 'tonal', color: 'primary' },
};

/** 시안 Size=Small, Variant=Tonal, Color=Secondary */
export const SmallTonalSecondary: Story = {
  args: { size: 'small', variant: 'tonal', color: 'secondary' },
};

/** 시안 Size=Small, Variant=Tonal, Color=Negative */
export const SmallTonalNegative: Story = {
  args: { size: 'small', variant: 'tonal', color: 'negative' },
};

/** 시안 Size=Small, Variant=Outlined, Color=Neutral */
export const SmallOutlinedNeutral: Story = {
  args: { size: 'small', variant: 'outlined', color: 'neutral' },
};

/** 시안 Size=Small, Variant=Outlined, Color=Primary */
export const SmallOutlinedPrimary: Story = {
  args: { size: 'small', variant: 'outlined', color: 'primary' },
};

/** 시안 Size=Small, Variant=Outlined, Color=Secondary */
export const SmallOutlinedSecondary: Story = {
  args: { size: 'small', variant: 'outlined', color: 'secondary' },
};

/** 시안 Size=Small, Variant=Outlined, Color=Negative */
export const SmallOutlinedNegative: Story = {
  args: { size: 'small', variant: 'outlined', color: 'negative' },
};

/** 시안 Size=Medium, Variant=Solid, Color=Neutral */
export const MediumSolidNeutral: Story = {
  args: { size: 'medium', variant: 'solid', color: 'neutral' },
};

/** 시안 Size=Medium, Variant=Solid, Color=Primary */
export const MediumSolidPrimary: Story = {
  args: { size: 'medium', variant: 'solid', color: 'primary' },
};

/** 시안 Size=Medium, Variant=Solid, Color=Secondary */
export const MediumSolidSecondary: Story = {
  args: { size: 'medium', variant: 'solid', color: 'secondary' },
};

/** 시안 Size=Medium, Variant=Solid, Color=Negative */
export const MediumSolidNegative: Story = {
  args: { size: 'medium', variant: 'solid', color: 'negative' },
};

/** 시안 Size=Medium, Variant=Tonal, Color=Neutral */
export const MediumTonalNeutral: Story = {
  args: { size: 'medium', variant: 'tonal', color: 'neutral' },
};

/** 시안 Size=Medium, Variant=Tonal, Color=Primary */
export const MediumTonalPrimary: Story = {
  args: { size: 'medium', variant: 'tonal', color: 'primary' },
};

/** 시안 Size=Medium, Variant=Tonal, Color=Secondary */
export const MediumTonalSecondary: Story = {
  args: { size: 'medium', variant: 'tonal', color: 'secondary' },
};

/** 시안 Size=Medium, Variant=Tonal, Color=Negative */
export const MediumTonalNegative: Story = {
  args: { size: 'medium', variant: 'tonal', color: 'negative' },
};

/** 시안 Size=Medium, Variant=Outlined, Color=Neutral */
export const MediumOutlinedNeutral: Story = {
  args: { size: 'medium', variant: 'outlined', color: 'neutral' },
};

/** 시안 Size=Medium, Variant=Outlined, Color=Primary */
export const MediumOutlinedPrimary: Story = {
  args: { size: 'medium', variant: 'outlined', color: 'primary' },
};

/** 시안 Size=Medium, Variant=Outlined, Color=Secondary */
export const MediumOutlinedSecondary: Story = {
  args: { size: 'medium', variant: 'outlined', color: 'secondary' },
};

/** 시안 Size=Medium, Variant=Outlined, Color=Negative */
export const MediumOutlinedNegative: Story = {
  args: { size: 'medium', variant: 'outlined', color: 'negative' },
};

/** 시안 Size=Large, Variant=Solid, Color=Neutral */
export const LargeSolidNeutral: Story = {
  args: { size: 'large', variant: 'solid', color: 'neutral' },
};

/** 시안 Size=Large, Variant=Solid, Color=Primary */
export const LargeSolidPrimary: Story = {
  args: { size: 'large', variant: 'solid', color: 'primary' },
};

/** 시안 Size=Large, Variant=Solid, Color=Secondary */
export const LargeSolidSecondary: Story = {
  args: { size: 'large', variant: 'solid', color: 'secondary' },
};

/** 시안 Size=Large, Variant=Solid, Color=Negative */
export const LargeSolidNegative: Story = {
  args: { size: 'large', variant: 'solid', color: 'negative' },
};

/** 시안 Size=Large, Variant=Tonal, Color=Neutral */
export const LargeTonalNeutral: Story = {
  args: { size: 'large', variant: 'tonal', color: 'neutral' },
};

/** 시안 Size=Large, Variant=Tonal, Color=Primary */
export const LargeTonalPrimary: Story = {
  args: { size: 'large', variant: 'tonal', color: 'primary' },
};

/** 시안 Size=Large, Variant=Tonal, Color=Secondary */
export const LargeTonalSecondary: Story = {
  args: { size: 'large', variant: 'tonal', color: 'secondary' },
};

/** 시안 Size=Large, Variant=Tonal, Color=Negative */
export const LargeTonalNegative: Story = {
  args: { size: 'large', variant: 'tonal', color: 'negative' },
};

/** 시안 Size=Large, Variant=Outlined, Color=Neutral */
export const LargeOutlinedNeutral: Story = {
  args: { size: 'large', variant: 'outlined', color: 'neutral' },
};

/** 시안 Size=Large, Variant=Outlined, Color=Primary */
export const LargeOutlinedPrimary: Story = {
  args: { size: 'large', variant: 'outlined', color: 'primary' },
};

/** 시안 Size=Large, Variant=Outlined, Color=Secondary */
export const LargeOutlinedSecondary: Story = {
  args: { size: 'large', variant: 'outlined', color: 'secondary' },
};

/** 시안 Size=Large, Variant=Outlined, Color=Negative */
export const LargeOutlinedNegative: Story = {
  args: { size: 'large', variant: 'outlined', color: 'negative' },
};

/** 시안 Size=XLarge, Variant=Solid, Color=Neutral */
export const XlargeSolidNeutral: Story = {
  args: { size: 'xlarge', variant: 'solid', color: 'neutral' },
};

/** 시안 Size=XLarge, Variant=Solid, Color=Primary */
export const XlargeSolidPrimary: Story = {
  args: { size: 'xlarge', variant: 'solid', color: 'primary' },
};

/** 시안 Size=XLarge, Variant=Solid, Color=Secondary */
export const XlargeSolidSecondary: Story = {
  args: { size: 'xlarge', variant: 'solid', color: 'secondary' },
};

/** 시안 Size=XLarge, Variant=Solid, Color=Negative */
export const XlargeSolidNegative: Story = {
  args: { size: 'xlarge', variant: 'solid', color: 'negative' },
};

/** 시안 Size=XLarge, Variant=Tonal, Color=Neutral */
export const XlargeTonalNeutral: Story = {
  args: { size: 'xlarge', variant: 'tonal', color: 'neutral' },
};

/** 시안 Size=XLarge, Variant=Tonal, Color=Primary */
export const XlargeTonalPrimary: Story = {
  args: { size: 'xlarge', variant: 'tonal', color: 'primary' },
};

/** 시안 Size=XLarge, Variant=Tonal, Color=Secondary */
export const XlargeTonalSecondary: Story = {
  args: { size: 'xlarge', variant: 'tonal', color: 'secondary' },
};

/** 시안 Size=XLarge, Variant=Tonal, Color=Negative */
export const XlargeTonalNegative: Story = {
  args: { size: 'xlarge', variant: 'tonal', color: 'negative' },
};

/** 시안 Size=XLarge, Variant=Outlined, Color=Neutral */
export const XlargeOutlinedNeutral: Story = {
  args: { size: 'xlarge', variant: 'outlined', color: 'neutral' },
};

/** 시안 Size=XLarge, Variant=Outlined, Color=Primary */
export const XlargeOutlinedPrimary: Story = {
  args: { size: 'xlarge', variant: 'outlined', color: 'primary' },
};

/** 시안 Size=XLarge, Variant=Outlined, Color=Secondary */
export const XlargeOutlinedSecondary: Story = {
  args: { size: 'xlarge', variant: 'outlined', color: 'secondary' },
};

/** 시안 Size=XLarge, Variant=Outlined, Color=Negative */
export const XlargeOutlinedNegative: Story = {
  args: { size: 'xlarge', variant: 'outlined', color: 'negative' },
};

/**
 * 시안 "앞 아이콘 on" — 세트에 아이콘이 켜진 칸이 없어 아이콘 자리만 보인다(아이콘 대기 · 크기 미정)
 */
export const WithLeading: Story = {
  args: {
    size: 'large',
    variant: 'solid',
    color: 'primary',
    leading: <PlaceholderIcon className="size-dimension-16" />,
  },
};
