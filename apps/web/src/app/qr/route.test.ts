// @vitest-environment node
// 잡으려는 실패: user-agent 가 없는 요청에서 던짐, 브라우저가 옛 목적지를 기억함(영구 이동 · 캐시)
import { NextRequest } from 'next/server';

import { describe, expect, it } from 'vitest';

import { GET } from '@/app/qr/route';

const ORIGIN = 'https://web.test';
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

function scan(headers: Record<string, string>) {
  return GET(new NextRequest(`${ORIGIN}/qr`, { headers }));
}

describe('GET /qr', () => {
  it.each([
    ['iPhone', { 'user-agent': IPHONE }],
    ['user-agent 없음', {}],
  ])('%s 는 웹 첫 화면으로 보낸다', (_name, headers) => {
    expect(scan(headers).headers.get('location')).toBe(`${ORIGIN}/`);
  });

  it('임시 이동으로 답하고 캐시하지 않는다', () => {
    const response = scan({ 'user-agent': IPHONE });

    expect(response.status).toBe(302);
    expect(response.headers.get('cache-control')).toBe('no-store');
  });
});
