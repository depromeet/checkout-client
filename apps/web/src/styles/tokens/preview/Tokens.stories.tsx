import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import rawTokens from '@/styles/tokens/figma-tokens.json';
import { figmaTokensSchema } from '@/styles/tokens/figma-tokens.schema';
import { TokensPreview } from '@/styles/tokens/preview/TokensPreview';
import { toPreview } from '@/styles/tokens/preview/utils';

const meta = {
  title: '토큰/전체',
  component: TokensPreview,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof TokensPreview>;

export default meta;

/** 색 · 상태 색 · 글자 · 간격 · 반경 · 투명도 · 크기 · 그림자 — figma-tokens.json 을 그대로 그린다 */
export const 전체: StoryObj<typeof meta> = {
  args: { preview: toPreview(figmaTokensSchema.parse(rawTokens)) },
};
