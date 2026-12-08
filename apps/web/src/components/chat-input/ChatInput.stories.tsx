import { useState } from 'react';

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { ChatInput } from '@/components/chat-input/ChatInput';

// 글자는 시안 그대로 — 안내 "메시지를 입력해주세요" · 채운 값 "입력한 내용" · 여러 줄 "하려는 일이나 기억나는 단서를 적어 주세요."
const LONG_SENTENCE = '하려는 일이나 기억나는 단서를 적어 주세요. ';
const MULTILINE_TEXT = LONG_SENTENCE.repeat(5).trim();
/** 시안 Limit — 최대 500자를 채운 값 */
const LIMIT_TEXT = LONG_SENTENCE.repeat(30).slice(0, 500);

/** 입력하면 실제로 줄 · 한도 상태가 바뀌도록 값을 들고 있는 틀 */
function ChatInputWithState({
  initialValue,
  glass,
  disabled,
  onSend,
}: {
  initialValue: string;
  glass: boolean;
  disabled?: boolean;
  onSend: () => void;
}) {
  const [value, setValue] = useState(initialValue);
  return (
    <ChatInput
      aria-label="메시지"
      sendLabel="보내기"
      placeholder="메시지를 입력해주세요"
      value={value}
      glass={glass}
      disabled={disabled}
      onChange={(event) => setValue(event.target.value)}
      onSend={onSend}
    />
  );
}

const meta = {
  title: '컴포넌트/Chat Input',
  component: ChatInputWithState,
  args: { initialValue: '', glass: false, onSend: fn() },
  // 시안 세트 바탕은 흰색 — 글래스(반투명 · 배경 흐림)가 보이게 회색 페이지 바탕 위에 둔다
  decorators: [
    (Story) => (
      <div className="w-[375px] bg-gray-50 p-20">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ChatInputWithState>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 State=Default, Glass=False */
export const Default: Story = {};

/** 시안 State=Filled, Glass=False — 전송 버튼이 켜진다 */
export const Filled: Story = {
  args: { initialValue: '입력한 내용' },
};

/** 시안 State=Multiline, Glass=False — 세로 배치, 4줄까지 보이고 그 이상은 칸 안에서 스크롤 */
export const Multiline: Story = {
  args: { initialValue: MULTILINE_TEXT },
};

/** 시안 State=Limit, Glass=False — 500자에 닿으면 위에 안내 */
export const Limit: Story = {
  args: { initialValue: LIMIT_TEXT },
};

/** 시안 State=Disabled, Glass=False */
export const Disabled: Story = {
  args: { disabled: true },
};

/** 시안 State=Default, Glass=True */
export const GlassDefault: Story = {
  args: { glass: true },
};

/** 시안 State=Filled, Glass=True */
export const GlassFilled: Story = {
  args: { glass: true, initialValue: '입력한 내용' },
};

/** 시안 State=Multiline, Glass=True */
export const GlassMultiline: Story = {
  args: { glass: true, initialValue: MULTILINE_TEXT },
};

/** 시안 State=Limit, Glass=True */
export const GlassLimit: Story = {
  args: { glass: true, initialValue: LIMIT_TEXT },
};

/** 시안 State=Disabled, Glass=True */
export const GlassDisabled: Story = {
  args: { glass: true, disabled: true },
};
