// 잡으려는 실패: 잘못된 주소에서 기록을 보내거나 원문을 현재 탭에서 열어 버린다.
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CollectionOriginalLink } from '@/features/collection/components/CollectionOriginalLink';

describe('CollectionOriginalLink', () => {
  it('서버가 준 시작 시점을 유지해 새 탭을 열고 그 뒤에 기록한다', async () => {
    const onOpen = vi.fn();
    const url = 'https://example.com/watch?v=video&t=90';
    render(
      <CollectionOriginalLink isImage={false} url={url} onOpen={onOpen} />,
    );

    const link = screen.getByRole('link', { name: '보러가기' });
    expect(link).toHaveAttribute('href', url);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    await userEvent.click(link);
    await waitFor(() => expect(onOpen).toHaveBeenCalledOnce());
  });

  it('허용하지 않는 주소에는 href를 만들지 않고 기록도 남기지 않는다', async () => {
    const onOpen = vi.fn();
    render(
      <CollectionOriginalLink
        isImage={false}
        url="data:text/plain,example"
        onOpen={onOpen}
      />,
    );

    const link = screen.getByRole('link', { name: '보러가기' });
    expect(link).toHaveAttribute('aria-disabled', 'true');
    expect(link).not.toHaveAttribute('href');
    await userEvent.click(link);
    expect(onOpen).not.toHaveBeenCalled();
  });
});
