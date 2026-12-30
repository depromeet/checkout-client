import { ROUTES } from '@/lib/routes';

type QrDevice = 'ios' | 'android' | 'other';

/**
 * 배너 QR 을 찍은 기기마다 보낼 곳. 앱이 스토어에 공개되면 그 기기 줄만 스토어 주소로 바꾼다.
 * 웹 경로와 `https://` 로 시작하는 주소를 모두 넣을 수 있다.
 */
export const QR_DESTINATIONS: Record<QrDevice, string> = {
  ios: ROUTES.home,
  android: ROUTES.home,
  other: ROUTES.home,
};

/** 요청의 user-agent 로 기기를 가른다. 맥이라고 알리는 iPad 는 요청만으로 알 수 없어 `other` 다 */
export function toQrDevice(userAgent: string): QrDevice {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return 'ios';
  if (/Android/i.test(userAgent)) return 'android';
  return 'other';
}
