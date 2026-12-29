// 잡으려는 실패: 폼 안에 두고 누르면 폼이 제출되는 것
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { PageIndicator } from '@/components/page-indicator/PageIndicator';

it('기본은 폼을 제출하지 않는 버튼이다', () => {
  render(<PageIndicator aria-label="1단계" />);
  expect(screen.getByRole('button', { name: '1단계' })).toHaveAttribute(
    'type',
    'button',
  );
});
