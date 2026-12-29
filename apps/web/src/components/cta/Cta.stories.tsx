import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Button } from '@/components/button/Button';
import { Cta } from '@/components/cta/Cta';

const meta = {
  title: '컴포넌트/CTA',
  component: Cta,
  args: { safeArea: true },
  // 시안 화면 폭 375 위에 둔다
  decorators: [
    (Story) => (
      <div style={{ width: 375 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Cta>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 Type=Single — Primary 하나 */
export const Single: Story = {
  args: {
    variant: 'single',
    children: (
      <Button variant="primary" size="large">
        확인
      </Button>
    ),
  },
};

/** 시안 Type=Double — Secondary · Primary 나란히 */
export const Double: Story = {
  args: {
    variant: 'double',
    children: (
      <>
        <Button variant="secondary" size="large">
          취소
        </Button>
        <Button variant="primary" size="large">
          확인
        </Button>
      </>
    ),
  },
};

/** 시안 Type=Vertical — Primary 위 · Text 아래 */
export const Vertical: Story = {
  args: {
    variant: 'vertical',
    children: (
      <>
        <Button variant="primary" size="large">
          확인
        </Button>
        <Button variant="text" size="large">
          다음에 할게요
        </Button>
      </>
    ),
  },
};

/** 시안 Background=Gradient — 위쪽이 투명에서 흰색으로 번진다. 번짐이 보이게 회색 바탕 위에 둔다 */
export const Gradient: Story = {
  args: {
    variant: 'single',
    background: 'gradient',
    children: (
      <Button variant="primary" size="large">
        확인
      </Button>
    ),
  },
  decorators: [
    (Story) => (
      <div className="bg-gray-150">
        <Story />
      </div>
    ),
  ],
};
