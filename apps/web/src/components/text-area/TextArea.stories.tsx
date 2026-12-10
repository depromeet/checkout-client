import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { userEvent, within } from 'storybook/test';

import { TextArea } from '@/components/text-area/TextArea';

// 글자 · 최대 수는 시안 그대로 — 카운터 "0/200" · 채운 글 "입력한 내용이 여러 줄로 들어가요."
const FILLED_TEXT =
  '입력한 내용이 여러 줄로 들어가요.\n줄이 길어지면 영역이 계속 늘어나요.\n이렇게요.';

const BASE_ARGS = {
  label: '레이블',
  placeholder: '내용을 입력해주세요',
  helper: '도움말을 입력해주세요',
  showCounter: true,
  maxLength: 200,
} as const;

const meta = {
  title: '컴포넌트/Text Area',
  component: TextArea,
  decorators: [
    (Story) => (
      <div className="w-[335px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TextArea>;

export default meta;
type Story = StoryObj<typeof TextArea>;

/** 시안 State=Default */
export const Default: Story = {
  args: BASE_ARGS,
};

/** 시안 State=Focused — 칸을 눌러 초점을 준다 */
export const Focused: Story = {
  args: BASE_ARGS,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('textbox'));
  },
};

/** 시안 State=Filled */
export const Filled: Story = {
  args: { ...BASE_ARGS, defaultValue: FILLED_TEXT },
};

/** 시안 State=Error */
export const Error: Story = {
  args: {
    ...BASE_ARGS,
    defaultValue: FILLED_TEXT,
    'aria-invalid': true,
    helper: '오류 메시지를 입력해주세요',
  },
};

/** 시안 State=Disabled */
export const Disabled: Story = {
  args: { ...BASE_ARGS, disabled: true },
};

/** 쓸 수 있는 빈 칸을 Disabled 바탕으로 — 시안 상세 빈 메모 칸(2942:21871). 포커스되면 흰 바탕 */
export const MutedResting: Story = {
  args: { ...BASE_ARGS, resting: 'muted' },
};
