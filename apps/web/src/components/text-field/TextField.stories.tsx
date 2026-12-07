import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { userEvent, within } from 'storybook/test';

import { TextField } from '@/components/text-field/TextField';

// 글자는 시안 그대로 — 레이블 "레이블" · 안내 "내용을 입력해주세요" · 도움말 "도움말을 입력해주세요"
const BASE_ARGS = {
  label: '레이블',
  placeholder: '내용을 입력해주세요',
  helper: '도움말을 입력해주세요',
} as const;

const meta = {
  title: '컴포넌트/Text Field',
  component: TextField,
  decorators: [
    (Story) => (
      <div className="w-[335px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof TextField>;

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
  args: { ...BASE_ARGS, defaultValue: '입력한 내용' },
};

/** 시안 State=Error — `aria-invalid` 와 도움말 자리의 오류 메시지 */
export const Error: Story = {
  args: {
    ...BASE_ARGS,
    defaultValue: '입력한 내용',
    'aria-invalid': true,
    helper: '오류 메시지를 입력해주세요',
  },
};

/** 시안 State=Disabled */
export const Disabled: Story = {
  args: { ...BASE_ARGS, disabled: true },
};
