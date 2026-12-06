import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Badge } from '@/components/badge/Badge';
import { IconButton } from '@/components/icon-button/IconButton';
import { SendFillIcon } from '@/components/icons/SendFillIcon';
import { Textarea } from '@/components/textarea/Textarea';

const meta = {
  title: '컴포넌트/Textarea',
  component: Textarea,
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 메모 입력 — 아래 줄 왼쪽에 글자 수 배지 */
export const WithCount: Story = {
  args: {
    'aria-label': '메모',
    placeholder: '메모를 입력할 수 있어요.',
    leading: (
      <Badge size="small" variant="tonal" color="neutral">
        0/200
      </Badge>
    ),
  },
};

/** 시안 질문 입력(CHAT-04) — 아래 줄 오른쪽에 보내기 */
export const WithSendButton: Story = {
  args: {
    'aria-label': '질문',
    rows: 4,
    placeholder: '하려는 일이나 기억나는 단서를 적어 주세요',
    trailing: (
      <IconButton
        variant="solid"
        size="small"
        icon={SendFillIcon}
        aria-label="보내기"
      />
    ),
  },
};
