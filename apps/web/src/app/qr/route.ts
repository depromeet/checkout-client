import { type NextRequest, NextResponse } from 'next/server';

import { QR_DESTINATIONS, toQrDevice } from '@/features/qr/utils';

/**
 * 인쇄된 배너 QR 의 주소 — 화면 없이 기기에 맞는 곳으로 보낸다. 인쇄물은 고칠 수 없으니 이 경로를 바꾸거나 지우지 않는다.
 * 보낼 곳이 나중에 바뀌므로 브라우저가 기억하지 않게 임시 이동(302) · `no-store` 로 답한다.
 */
export function GET(request: NextRequest) {
  const device = toQrDevice(request.headers.get('user-agent') ?? '');
  const response = NextResponse.redirect(
    new URL(QR_DESTINATIONS[device], request.nextUrl.origin),
    302,
  );
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
