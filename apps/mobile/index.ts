import { registerRootComponent } from 'expo';

// 안드로이드 공유 시트(`shareExtension`)를 앱 번들에 등록한다 — iOS 는 공유 확장이 따로 번들해서 할 일이 없다
import '@/features/share/register-share-sheet';

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
