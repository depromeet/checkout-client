// 공유 확장 진입점 — 공유 시트에서 CheckOut 을 고르면 앱과 다른 프로세스에서 이 번들만 뜬다.
// 등록 이름 "shareExtension" 은 expo-share-extension 이 정한 값이라 바꾸지 않는다.
import { AppRegistry } from 'react-native';

import { IosShareSheet } from '@/features/share/components/ios-share-sheet';

AppRegistry.registerComponent('shareExtension', () => IosShareSheet);
