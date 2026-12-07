import { describe, expect, it } from 'vitest';

import { cn } from '@/lib/cn';

describe('cn', () => {
  it('조건이 거짓인 클래스는 빠진다', () => {
    expect(cn('p-2', false && 'hidden', undefined, 'text-sm')).toBe(
      'p-2 text-sm',
    );
  });

  it('같은 속성의 Tailwind 클래스가 겹치면 뒤의 것만 남는다', () => {
    expect(cn('py-1 px-2', 'px-4')).toBe('py-1 px-4');
  });

  // 잡으려는 실패: 디자인 토큰 이름을 tailwind-merge 가 몰라서, 덮어쓰려던 토큰 클래스가 둘 다 남는다
  it.each([
    ['typo-body-1-normal-bold', 'typo-caption-1-regular'],
    ['p-0_5', 'p-4'],
    ['rounded-12', 'rounded-full'],
    ['rounded-icon-button-radius-small', 'rounded-chat-input-send-radius'],
    ['shadow-normal-small', 'shadow-spread-medium'],
    ['drop-shadow-small', 'drop-shadow-xlarge'],
    ['text-gray-500', 'text-foreground-negative-primary'],
    ['size-24', 'size-dimension-18'],
    ['w-dimension-18', 'w-full'],
    ['h-dimension-36', 'h-dimension-40'],
  ])('토큰 클래스 %s 를 %s 로 덮으면 뒤의 것만 남는다', (before, after) => {
    expect(cn(before, after)).toBe(after);
  });

  it('글자 스타일과 글자색은 서로 지우지 않는다', () => {
    expect(
      cn('typo-body-1-normal-bold', 'text-foreground-negative-primary'),
    ).toBe('typo-body-1-normal-bold text-foreground-negative-primary');
  });

  it('테두리 두께 토큰과 테두리 색은 서로 지우지 않고, 두께 토큰끼리는 뒤의 것만 남는다', () => {
    expect(cn('border-width-field-border', 'border-border')).toBe(
      'border-width-field-border border-border',
    );
    expect(
      cn('border-width-field-border', 'border-width-field-border-focus'),
    ).toBe('border-width-field-border-focus');
  });

  it('그림자 크기와 그림자 색은 서로 지우지 않는다', () => {
    expect(cn('shadow-normal-small', 'shadow-gray-500')).toBe(
      'shadow-normal-small shadow-gray-500',
    );
  });
});
