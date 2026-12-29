import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Fab } from '@/components/fab/Fab';

// props 가 Type 마다 갈리는 유니온(Icon 은 aria-label 필수)이라 Storybook args 타입이 풀리지 않는다 — 스토리는 render 로 그린다
const meta = {
  title: '컴포넌트/FAB',
  // 떠 있는 버튼이라 그림자가 보이게 시안 바탕(`gray/50`) 위에 둔다
  decorators: [
    (Story) => (
      <div className="bg-gray-50 p-16">
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 Type=Icon — 이름은 Extended 의 시안 글자 "최신 메시지" */
export const Icon: Story = {
  render: () => <Fab variant="icon" aria-label="최신 메시지" />,
};

/** 시안 Type=Extended */
export const Extended: Story = {
  render: () => <Fab variant="extended">최신 메시지</Fab>,
};

/** 시안 Property 1=Primary — 담기 메뉴 열기 */
export const Primary: Story = {
  render: () => <Fab variant="primary" aria-label="담기 메뉴 열기" />,
};

/** 시안 Property 1=Close — 담기 메뉴 닫기 */
export const Close: Story = {
  render: () => <Fab variant="close" aria-label="담기 메뉴 닫기" />,
};
