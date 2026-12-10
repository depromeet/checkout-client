import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { InlineAlert } from '@/components/inline-alert/InlineAlert';
import { RetryAction } from '@/components/retry-action/RetryAction';

const meta = {
  title: '컴포넌트/Inline Alert',
  component: InlineAlert,
  decorators: [
    (Story) => (
      <div className="w-[335px]">
        <Story />
      </div>
    ),
  ],
  args: {
    title: '일시적인 오류로 정리하지 못했어요.',
    children: '저장한 링크와 메모는 그대로 남아 있어요.',
  },
} satisfies Meta<typeof InlineAlert>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 Cause=Temporary — 아래에 [다시 정리하기] */
export const Temporary: Story = {
  args: {
    action: <RetryAction remaining="오늘 4회 남음">다시 정리하기</RetryAction>,
  },
};

/** 시안 Cause=Restricted — 버튼 없음 */
export const Restricted: Story = {
  args: { title: '원문 정보를 가져올 수 없어요.' },
};

/** 시안 Cause=Limit — 누를 수 없는 [다시 정리하기] */
export const Limit: Story = {
  args: {
    title: '오늘의 정리 한도를 초과했어요',
    children: '내일 다시 시도할 수 있어요.',
    action: (
      <RetryAction disabled remaining="오늘 0회 남음">
        다시 정리하기
      </RetryAction>
    ),
  },
};
