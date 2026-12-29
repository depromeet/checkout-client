import { AppRegistry } from 'react-native';

import { AndroidShareSheet } from '@/features/share/components/android-share-sheet';

// 안드로이드 공유 시트를 앱 번들에 등록한다 — ShareActivity(plugins/with-android-share-activity.js)가 이 이름으로 띄운다.
// 이름은 iOS 공유 확장(index.share.js)과 같다.
AppRegistry.registerComponent('shareExtension', () => AndroidShareSheet);
