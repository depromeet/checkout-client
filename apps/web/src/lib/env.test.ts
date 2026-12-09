// 잡으려는 실패: 로컬 · dev · PR 미리보기에서 GTM 이 실려 운영 통계에 개발 트래픽이 섞이는 것,
// 운영에서 컨테이너 ID 가 빠졌는데 GTM 없이 조용히 배포되는 것
import { afterEach, describe, expect, it, vi } from 'vitest';

import { getGtmId } from '@/lib/env';

describe('getGtmId', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('운영 배포면 컨테이너 ID 를 돌려준다', () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    vi.stubEnv('GTM_ID', 'GTM-TEST123');

    expect(getGtmId()).toBe('GTM-TEST123');
  });

  it.each(['preview', 'development', undefined])(
    'VERCEL_ENV 가 %s 면 컨테이너 ID 가 있어도 null',
    (vercelEnv) => {
      vi.stubEnv('VERCEL_ENV', vercelEnv);
      vi.stubEnv('GTM_ID', 'GTM-TEST123');

      expect(getGtmId()).toBeNull();
    },
  );

  it.each(['', 'G-TEST123'])(
    '운영인데 컨테이너 ID 가 "%s" 면 멈춘다',
    (gtmId) => {
      vi.stubEnv('VERCEL_ENV', 'production');
      vi.stubEnv('GTM_ID', gtmId);

      expect(() => getGtmId()).toThrow();
    },
  );
});
