import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Button } from '@/components/button/Button';
import { IconButton } from '@/components/icon-button/IconButton';
import { SendFillIcon } from '@/components/icons/SendFillIcon';
import { Textfield } from '@/components/textfield/Textfield';

const meta = {
  title: '컴포넌트/Textfield',
  component: Textfield,
} satisfies Meta<typeof Textfield>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 Trailing Button=False */
export const Default: Story = {
  args: { 'aria-label': '링크', placeholder: '담아둘 링크를 붙여넣어 주세요.' },
};

/** 시안 Trailing Button=True — 채팅 입력 + 보내기 */
export const WithSendButton: Story = {
  args: {
    'aria-label': '질문',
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

/** 링크 입력 + "저장하기" 작은 버튼 */
export const WithSaveButton: Story = {
  args: {
    'aria-label': '링크',
    placeholder: '담아둘 링크를 붙여넣어 주세요.',
    trailing: (
      <Button variant="primary" size="small">
        저장하기
      </Button>
    ),
  },
};
