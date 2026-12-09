// 잡으려는 실패: 앞 아이콘이 글자 뒤에 그려지거나, 아이콘이 화면 낭독기에 읽혀 배지 글자가 흐려지는 것
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Badge } from '@/components/badge/Badge';
import { PlaceholderIcon } from '@/components/icons/PlaceholderIcon';

describe('Badge', () => {
  it('앞 아이콘은 글자 앞에 숨겨진 채 그려지고, 배지는 글자만 읽힌다', () => {
    render(
      <Badge
        size="large"
        variant="solid"
        color="primary"
        icon={PlaceholderIcon}
      >
        뱃지
      </Badge>,
    );

    const badge = screen.getByText('뱃지');
    const icon = badge.querySelector('svg');
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(badge.firstChild).toBe(icon);
    expect(badge).toHaveTextContent(/^뱃지$/);
  });
});
