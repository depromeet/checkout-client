import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { CollectionLoadError } from '@/features/collection/components/CollectionLoadError';

const meta = {
  title: '컬렉션/불러오기 실패',
  component: CollectionLoadError,
  args: { onRetry: fn() },
} satisfies Meta<typeof CollectionLoadError>;

export default meta;

/** 시안 "목록 · 불러오기 실패" 5804:29285 */
export const Default: StoryObj<typeof meta> = {};
