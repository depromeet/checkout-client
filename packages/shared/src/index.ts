// 웹(Next)과 앱(Expo)이 함께 쓰는 코드. 빌드 없이 소스를 그대로 내보낸다.
export {
  parseWebToAppMessage,
  readAppVersion,
  toAppUserAgent,
  type WebToAppMessage,
  webToAppMessageSchema,
} from './app-bridge';
