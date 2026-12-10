import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Alert } from '@/components/alert/Alert';
import { Button } from '@/components/button/Button';

const meta = {
  title: '컴포넌트/Alert',
  component: Alert,
  decorators: [
    (Story) => (
      <div className="w-[353px]">
        <Story />
      </div>
    ),
  ],
  args: {
    children:
      '외부 AI 전송 동의를 철회해서 지금은 질문할 수 없어요. 나눈 대화는 그대로 볼 수 있어요.',
    action: (
      <Button type="button" variant="action" size="small">
        다시 동의하기
      </Button>
    ),
  },
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 동의 철회 · 챗봇 (시안 3009:21700) */
export const ConsentWithdrawn: Story = {};

/** 대화가 있는데 저장물이 0개 (디자인 답변 12/10) */
export const NoSavedItems: Story = {
  args: {
    children:
      '담아둔 정보가 없어서 지금은 질문할 수 없어요. 정보를 담으면 다시 물어볼 수 있어요.',
    action: (
      <Button type="button" variant="action" size="small">
        첫 링크 담기
      </Button>
    ),
  },
};
