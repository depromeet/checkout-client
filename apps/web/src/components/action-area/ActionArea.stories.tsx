import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { ActionArea } from '@/components/action-area/ActionArea';
import { Button } from '@/components/button/Button';

const meta = {
  title: '컴포넌트/ActionArea',
  component: ActionArea,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ActionArea>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 Variant=Strong — 주 버튼 위, 보조 버튼 아래(회원 탈퇴 확인) */
export const Strong: Story = {
  args: {
    variant: 'strong',
    children: (
      <>
        <Button variant="primary" size="large">
          탈퇴하기
        </Button>
        <Button variant="outlined" size="large">
          취소
        </Button>
      </>
    ),
  },
};

/** 시안 Variant=Neutral — 나란히 같은 폭 */
export const Neutral: Story = {
  args: {
    variant: 'neutral',
    children: (
      <>
        <Button variant="outlined" size="large">
          취소
        </Button>
        <Button variant="primary" size="large">
          다시 시도하기
        </Button>
      </>
    ),
  },
};
