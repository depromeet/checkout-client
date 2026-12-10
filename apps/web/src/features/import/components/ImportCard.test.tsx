// 잡으려는 실패: 카드가 상태와 다른 칩을 보이는 것, 제목이 없을 때 빈 줄을 보이는 것,
// 플랫폼 이름이 없을 때 앞에 구분점만 남는 것, 아래 줄에 상태와 다른 안내를 보이는 것,
// [다시 정리하기]가 원문 접근 제한에 보이거나 다시 정리할 수 없을 때 눌리는 것,
// [다시 정리하기]를 보내는 동안 정리 실패 안내와 버튼이 남는 것,
// 정리 실패 카드가 저장물 상세로 가지 않거나 정리 중 카드가 가 버리는 것,
// [다시 정리하기]가 링크 안에 들어가 상세로 가 버리는 것
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ImportCard } from '@/features/import/components/ImportCard';
import { importCardSchema } from '@/lib/api/import-card.schema';

const REQUESTED_AT = '2026-12-12T03:00:00Z';
const THREE_MINUTES_LATER = Date.parse(REQUESTED_AT) + 3 * 60_000;

const card = importCardSchema.parse({
  itemId: 1,
  originalUrl: 'https://brunch.co.kr/@example/123',
  title: '작은 습관을 만드는 방법',
  platform: 'OTHER',
  platformName: '브런치',
  chip: 'PENDING',
  failReason: null,
  retryable: false,
  memoNeeded: false,
  reclassifying: false,
  inCollection: false,
  requestedAt: REQUESTED_AT,
  savedAt: REQUESTED_AT,
});

const noop = () => {};

describe('ImportCard', () => {
  it('플랫폼 이름 · 정리 시작 시점과 제목을 보인다', () => {
    render(
      <ImportCard
        card={card}
        now={THREE_MINUTES_LATER}
        retrying={false}
        onRetry={noop}
      />,
    );

    expect(screen.getByText('브런치')).toBeInTheDocument();
    expect(screen.getByText('3분 전')).toBeInTheDocument();
    expect(screen.getByText('작은 습관을 만드는 방법')).toBeInTheDocument();
  });

  it('제목이 없으면 링크를 보인다', () => {
    render(
      <ImportCard
        card={{ ...card, title: null }}
        now={THREE_MINUTES_LATER}
        retrying={false}
        onRetry={noop}
      />,
    );

    expect(
      screen.getByText('https://brunch.co.kr/@example/123'),
    ).toBeInTheDocument();
  });

  it('플랫폼 이름이 없으면 구분점 없이 시간만 보인다', () => {
    render(
      <ImportCard
        card={{ ...card, platformName: null }}
        now={THREE_MINUTES_LATER}
        retrying={false}
        onRetry={noop}
      />,
    );

    expect(screen.getByText('3분 전')).toBeInTheDocument();
    expect(screen.queryByText('·')).not.toBeInTheDocument();
  });

  it.each([
    ['PENDING', '정리 전'],
    ['PROCESSING', '정리 중'],
    ['FAILED', '정리 실패'],
  ] as const)('칩 %s 는 "%s" 로 보인다', (chip, label) => {
    render(
      <ImportCard
        card={{ ...card, chip }}
        now={THREE_MINUTES_LATER}
        retrying={false}
        onRetry={noop}
      />,
    );

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it('칩이 없는 카드(정리가 끝난 미분류)는 칩을 보이지 않는다', () => {
    render(
      <ImportCard
        card={{ ...card, chip: null }}
        now={THREE_MINUTES_LATER}
        retrying={false}
        onRetry={noop}
      />,
    );

    for (const label of ['정리 전', '정리 중', '정리 실패'])
      expect(screen.queryByText(label)).not.toBeInTheDocument();
  });

  it('재분류 중이면 아래 줄에 분류 중 안내를 보인다', () => {
    render(
      <ImportCard
        card={{ ...card, chip: 'PROCESSING', reclassifying: true }}
        now={THREE_MINUTES_LATER}
        retrying={false}
        onRetry={noop}
      />,
    );

    expect(screen.getByText('카테고리 분류 중')).toBeInTheDocument();
  });

  it('링크만 저장되고 메모가 없으면 아래 줄에 링크만 안내를 보인다', () => {
    render(
      <ImportCard
        card={{ ...card, chip: null, memoNeeded: true }}
        now={THREE_MINUTES_LATER}
        retrying={false}
        onRetry={noop}
      />,
    );

    expect(
      screen.getByText('링크만 저장된 자료예요. 메모를 입력해주세요.'),
    ).toBeInTheDocument();
  });

  it('다시 정리할 수 있는 실패 카드에서 [다시 정리하기]를 누르면 알린다', async () => {
    const onRetry = vi.fn();
    render(
      <ImportCard
        card={{
          ...card,
          chip: 'FAILED',
          failReason: 'TEMPORARY',
          retryable: true,
        }}
        now={THREE_MINUTES_LATER}
        retrying={false}
        onRetry={onRetry}
      />,
    );

    expect(
      screen.getByText('일시적인 오류로 정리하지 못했어요.'),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: '다시 정리하기' }),
    );
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('다시 정리할 수 없으면 [다시 정리하기]가 꺼져 있다', async () => {
    const onRetry = vi.fn();
    render(
      <ImportCard
        card={{
          ...card,
          chip: 'FAILED',
          failReason: 'DAILY_LIMIT',
          retryable: false,
        }}
        now={THREE_MINUTES_LATER}
        retrying={false}
        onRetry={onRetry}
      />,
    );

    const retry = screen.getByRole('button', { name: '다시 정리하기' });
    expect(retry).toBeDisabled();
    await userEvent.click(retry);
    expect(onRetry).not.toHaveBeenCalled();
  });

  it('원문 접근 제한에는 [다시 정리하기]가 없다', () => {
    render(
      <ImportCard
        card={{ ...card, chip: 'FAILED', failReason: 'ACCESS_DENIED' }}
        now={THREE_MINUTES_LATER}
        retrying={false}
        onRetry={noop}
      />,
    );

    expect(screen.getByText('원문에 접근할 수 없어요.')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '다시 정리하기' }),
    ).not.toBeInTheDocument();
  });

  it('정리 전 카드는 아래 줄이 없다', () => {
    render(
      <ImportCard
        card={card}
        now={THREE_MINUTES_LATER}
        retrying={false}
        onRetry={noop}
      />,
    );

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByText('카테고리 분류 중')).not.toBeInTheDocument();
  });

  it('[다시 정리하기]를 보내는 동안은 정리 중 칩만 보이고 분류 중 문구와 실패 안내를 숨긴다', () => {
    render(
      <ImportCard
        card={{
          ...card,
          chip: 'FAILED',
          failReason: 'TEMPORARY',
          retryable: true,
        }}
        now={THREE_MINUTES_LATER}
        retrying
        onRetry={noop}
      />,
    );

    expect(screen.getByText('정리 중')).toBeInTheDocument();
    expect(screen.queryByText('정리 실패')).not.toBeInTheDocument();
    expect(screen.queryByText('카테고리 분류 중')).not.toBeInTheDocument();
    expect(
      screen.queryByText('일시적인 오류로 정리하지 못했어요.'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '다시 정리하기' }),
    ).not.toBeInTheDocument();
  });

  it('카드는 가져오기에서 들어온 저장물 상세로 가고, [다시 정리하기]는 링크 밖에 있다', () => {
    render(
      <ImportCard
        card={{
          ...card,
          chip: 'FAILED',
          failReason: 'TEMPORARY',
          retryable: true,
        }}
        now={THREE_MINUTES_LATER}
        retrying={false}
        onRetry={noop}
      />,
    );

    const link = screen.getByRole('link');
    expect(link).toHaveAttribute(
      'href',
      `/collection/items/${card.itemId}?from=import`,
    );
    expect(link).not.toContainElement(
      screen.getByRole('button', { name: '다시 정리하기' }),
    );
  });

  it('[다시 정리하기]를 보내는 동안은 정리 중이라 상세로 가지 않는다', () => {
    render(
      <ImportCard
        card={{
          ...card,
          chip: 'FAILED',
          failReason: 'TEMPORARY',
          retryable: true,
        }}
        now={THREE_MINUTES_LATER}
        retrying
        onRetry={noop}
      />,
    );

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
