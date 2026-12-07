// 잡으려는 실패: 불러오기 실패를 알리지 않거나, [다시 불러오기]를 눌러도 다시 받지 않는 것
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CollectionLoadError } from '@/features/collection/components/CollectionLoadError';

describe('CollectionLoadError', () => {
  it('실패를 알리고, 다시 불러오기를 누르면 onRetry 를 부른다', async () => {
    const onRetry = vi.fn();
    render(<CollectionLoadError onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      '정보를 불러오지 못했어요.',
    );
    await userEvent.click(
      screen.getByRole('button', { name: '다시 불러오기' }),
    );
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
