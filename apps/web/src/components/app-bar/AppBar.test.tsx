// 잡으려는 실패: 제목이 화면 제목(h1)으로 읽히지 않거나, Large 에서 제목이 두 번 그려지거나, 슬롯에 넣은 뒤로 가기가 동작하지 않는 것
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AppBar } from '@/components/app-bar/AppBar';
import { IconButton } from '@/components/icon-button/IconButton';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';

describe('AppBar', () => {
  it('제목을 화면 제목으로 그리고, leading 의 뒤로 가기를 누르면 넘긴 동작을 부른다', async () => {
    const onBack = vi.fn();
    render(
      <AppBar
        variant="center"
        leading={
          <IconButton
            variant="ghost"
            size="medium"
            icon={CaretLeftIcon}
            aria-label="뒤로 가기"
            onClick={onBack}
          />
        }
      >
        계정 정보
      </AppBar>,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: '계정 정보' }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '뒤로 가기' }));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it('Large 는 제목을 큰 제목 하나로만 그린다', () => {
    render(<AppBar variant="large">가져오기</AppBar>);

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole('heading', { level: 1, name: '가져오기' }),
    ).toBeInTheDocument();
  });
});
