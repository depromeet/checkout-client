// 잡으려는 실패: 오프라인에서 변경 요청이 실패하지 않고 연결될 때까지 멈춰, 실패 안내 없이 바뀐 것처럼 보이다가 다시 연결되면 몰래 보내진다(#298).
import { MutationObserver, onlineManager } from '@tanstack/react-query';
import { afterEach, describe, expect, it } from 'vitest';

import { makeQueryClient } from '@/lib/query/get-query-client';

afterEach(() => {
  onlineManager.setOnline(true);
});

describe('makeQueryClient', () => {
  it('오프라인이어도 변경 요청은 멈추지 않고 보내 실패로 끝난다', async () => {
    onlineManager.setOnline(false);
    const observer = new MutationObserver(makeQueryClient(), {
      mutationFn: () => Promise.reject(new Error('연결 끊김')),
    });

    await expect(observer.mutate()).rejects.toThrow('연결 끊김');
  });
});
