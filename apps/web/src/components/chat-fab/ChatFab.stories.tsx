import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { ChatFab } from '@/components/chat-fab/ChatFab';
import { DotsThreeIcon } from '@/components/icons/DotsThreeIcon';

const meta = {
  title: '컴포넌트/Chat FAB',
  component: ChatFab,
  // 유리 버튼이라 뒤가 비치게 시안 바탕(`gray/50`) 위에 둔다
  decorators: [
    (Story) => (
      <div className="bg-gray-50 p-16">
        <Story />
      </div>
    ),
  ],
  args: { icon: DotsThreeIcon, 'aria-label': '더보기' },
} satisfies Meta<typeof ChatFab>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 Property 1=Default — 기본 아이콘 `dots-three` */
export const Default: Story = {};
