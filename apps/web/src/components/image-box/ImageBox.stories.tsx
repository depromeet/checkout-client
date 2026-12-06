import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { ImageBox } from '@/components/image-box/ImageBox';

// 시안 칸은 이미지 없이 자리 표시만 그려져 있다 — 스토리도 자리 표시로 둔다
const meta = {
  title: '컴포넌트/Image Box',
  component: ImageBox,
  args: { src: null },
} satisfies Meta<typeof ImageBox>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 Ratio=1:1 */
export const Ratio1To1: Story = {
  args: { ratio: '1:1' },
};

/** 시안 Ratio=4:3 */
export const Ratio4To3: Story = {
  args: { ratio: '4:3' },
};

/** 시안 Ratio=3:4 */
export const Ratio3To4: Story = {
  args: { ratio: '3:4' },
};

/** 시안 Ratio=16:9 */
export const Ratio16To9: Story = {
  args: { ratio: '16:9' },
};
