// 잡으려는 실패:
// - 웹뷰 안 다른 페이지 · iframe 이 보낸 엉뚱한 문자열을 앱이 메시지로 처리한다
// - 새 웹이 보낸 모르는 메시지에 옛 앱이 깨진다
// - 사용자 에이전트의 앱 표시를 못 읽거나, 비슷한 이름을 앱으로 잘못 읽는다
// - 옛 앱 버전을 새 버전으로 잘못 비교해(문자열 비교 · 모르는 모양) 새 셸에 기대는 웹 갈래를 옛 앱에서 켠다
import { describe, expect, it } from 'vitest';

import {
  isAppVersionAtLeast,
  parseWebToAppMessage,
  readAppVersion,
  SHARED_FILE_PART_MAX_BYTES,
  toAppUserAgent,
} from './app-bridge';

describe('parseWebToAppMessage', () => {
  it('정해진 메시지를 읽는다', () => {
    expect(parseWebToAppMessage('{"type":"LOGOUT"}')).toEqual({
      type: 'LOGOUT',
    });
    expect(parseWebToAppMessage('{"type":"WITHDRAW"}')).toEqual({
      type: 'WITHDRAW',
    });
    expect(parseWebToAppMessage('{"type":"MODAL_OPENED"}')).toEqual({
      type: 'MODAL_OPENED',
    });
    expect(parseWebToAppMessage('{"type":"MODAL_CLOSED"}')).toEqual({
      type: 'MODAL_CLOSED',
    });
  });

  it('공유받은 파일의 구간 부탁은 크기를 넘기거나 자리가 음수면 받지 않는다', () => {
    const read = (offset: number, length: number) =>
      parseWebToAppMessage(
        JSON.stringify({
          type: 'READ_SHARED_FILE',
          payload: { requestId: 'a', offset, length },
        }),
      );
    expect(read(0, SHARED_FILE_PART_MAX_BYTES)).not.toBeNull();
    expect(read(0, SHARED_FILE_PART_MAX_BYTES + 1)).toBeNull();
    expect(read(-1, 1)).toBeNull();
  });

  it('JSON 이 아니면 null', () => {
    expect(parseWebToAppMessage('LOGOUT')).toBeNull();
  });

  it('모르는 메시지는 null — 옛 앱이 새 메시지를 무시한다', () => {
    expect(parseWebToAppMessage('{"type":"OPEN_CAMERA"}')).toBeNull();
    expect(parseWebToAppMessage('{"action":"LOGOUT"}')).toBeNull();
  });
});

describe('readAppVersion', () => {
  const IOS_WEBVIEW =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';

  it('셸이 덧붙인 앱 버전을 읽는다', () => {
    expect(readAppVersion(`${IOS_WEBVIEW} ${toAppUserAgent('1.0.0')}`)).toBe(
      '1.0.0',
    );
  });

  it('앱 표시가 없으면(브라우저) null', () => {
    expect(readAppVersion(IOS_WEBVIEW)).toBeNull();
  });

  it('이름이 붙어 이어진 다른 표시는 앱으로 보지 않는다', () => {
    expect(readAppVersion(`${IOS_WEBVIEW} NotCheckOutApp/1.0.0`)).toBeNull();
  });
});

describe('isAppVersionAtLeast', () => {
  it('같거나 높은 버전이면 true 다', () => {
    expect(isAppVersionAtLeast('1.1.0', '1.1.0')).toBe(true);
    expect(isAppVersionAtLeast('1.2.0', '1.1.0')).toBe(true);
    expect(isAppVersionAtLeast('2.0.0', '1.10.0')).toBe(true);
  });

  it('낮은 버전이면 false 다 — 칸마다 숫자로 비교한다', () => {
    expect(isAppVersionAtLeast('1.0.0', '1.1.0')).toBe(false);
    expect(isAppVersionAtLeast('1.9.0', '1.10.0')).toBe(false);
  });

  it('모양이 다른 버전은 옛 앱으로 본다', () => {
    expect(isAppVersionAtLeast('1.1.0-beta', '1.1.0')).toBe(false);
    expect(isAppVersionAtLeast('', '1.1.0')).toBe(false);
  });
});
