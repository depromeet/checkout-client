// 안드로이드 공유 시트 — 다른 앱의 공유하기에서 CheckOut 을 고르면, 앱으로 넘어가지 않고 창이 투명한 Activity 가 그 앱 위에 뜬다(결정 기록 0027).
// 화면은 iOS 공유 확장과 같은 React Native 컴포넌트(`shareExtension`, src/features/share/register-share-sheet.android.ts)를 앱 번들에서 그린다.
// - 매니페스트: ShareActivity + SEND text/plain(링크 · 글) · message/*(카카오톡 대화 파일) 받기
// - 스타일: 창 배경을 투명하게 — 딤과 시트는 JS(components/android-share-sheet.tsx)가 그린다
// - ShareActivity.kt: 공유받은 글(EXTRA_TEXT) · 제목(EXTRA_SUBJECT)을 initialProps `text` · `subject` 로, 파일(EXTRA_STREAM)은 `files` 로 넘기고, JS 의 BackHandler.exitApp() 을 finish() 로 받는다.
//   앱이 켜져 있으면 React Native 를 앱과 같이 쓰므로, 시트가 뜨고 닫힌 것이 앱에 전해지지 않게 한다
//   세로 고정도 매니페스트가 아니라 여기서 한다 — 매니페스트에 적으면 안드로이드 8.0 에서 시트를 열 때 앱이 죽는다
// - 시트는 가려지면 끝난다(noHistory) — 앱을 연 뒤 따로 닫지 않는다
const fs = require('fs');
const path = require('path');

const {
  AndroidConfig,
  withAndroidManifest,
  withAndroidStyles,
  withDangerousMod,
} = require('expo/config-plugins');

const ACTIVITY_NAME = 'dev.checkout.share.ShareActivity';
const THEME_NAME = 'Theme.CheckOutShare';

function withShareActivityManifest(config) {
  return withAndroidManifest(config, (nextConfig) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(
      nextConfig.modResults,
    );
    const activities = (app.activity ?? []).filter(
      (activity) =>
        activity.$['android:name'] !== ACTIVITY_NAME &&
        activity.$['android:name'] !== '.ShareActivity',
    );
    activities.push({
      $: {
        'android:name': ACTIVITY_NAME,
        'android:exported': 'true',
        'android:theme': `@style/${THEME_NAME}`,
        // 앱 화면 묶음(task)에 끼지 않고, 최근 앱 목록에도 남지 않게 — 닫으면 공유한 앱으로 돌아간다
        'android:taskAffinity': '',
        'android:excludeFromRecents': 'true',
        // 다른 화면에 가려지면 시스템이 끝낸다 — [앱 열기]로 앱이 앞에 와도 시트가 뒤에 남지 않게(남으면 앱에서 뒤로 가기 때 다시 뜬다)
        'android:noHistory': 'true',
        'android:windowSoftInputMode': 'adjustResize',
        'android:configChanges':
          'keyboard|keyboardHidden|orientation|screenSize|screenLayout|uiMode|smallestScreenSize',
      },
      'intent-filter': [
        {
          action: [{ $: { 'android:name': 'android.intent.action.SEND' } }],
          category: [
            { $: { 'android:name': 'android.intent.category.DEFAULT' } },
          ],
          data: [
            { $: { 'android:mimeType': 'text/plain' } },
            // 카카오톡은 내보낸 대화(.txt)를 메일 형식 `message/rfc822; charset="UTF8"` 로 공유한다(2027-01-01 26.11.1 실측).
            // 뒤에 붙은 값 때문에 `message/rfc822` 로는 맞지 않아 `message/*` 로 받는다
            { $: { 'android:mimeType': 'message/*' } },
          ],
        },
      ],
    });
    app.activity = activities;
    return nextConfig;
  });
}

function withShareActivityTheme(config) {
  return withAndroidStyles(config, (nextConfig) => {
    const items = {
      'android:windowIsTranslucent': 'true',
      'android:windowBackground': '@android:color/transparent',
      'android:windowNoTitle': 'true',
      'android:windowAnimationStyle': '@android:style/Animation.Translucent',
      'android:statusBarColor': '@android:color/transparent',
      'android:navigationBarColor': '@android:color/transparent',
    };
    const styles = nextConfig.modResults.resources.style ?? [];
    nextConfig.modResults.resources.style = [
      ...styles.filter((style) => style.$.name !== THEME_NAME),
      {
        $: { name: THEME_NAME, parent: 'Theme.AppCompat.Light.NoActionBar' },
        item: Object.entries(items).map(([name, value]) => ({
          $: { name },
          _: value,
        })),
      },
    ];
    return nextConfig;
  });
}

function withShareActivitySource(config) {
  return withDangerousMod(config, [
    'android',
    (nextConfig) => {
      const dir = path.join(
        nextConfig.modRequest.platformProjectRoot,
        'app/src/main/java',
        'dev/checkout/share',
      );
      fs.mkdirSync(dir, { recursive: true });
      fs.copyFileSync(
        path.join(
          nextConfig.modRequest.projectRoot,
          'modules/share-activity/android/ShareActivity.kt',
        ),
        path.join(dir, 'ShareActivity.kt'),
      );
      return nextConfig;
    },
  ]);
}

module.exports = function withAndroidShareActivity(config) {
  return withShareActivitySource(
    withShareActivityTheme(withShareActivityManifest(config)),
  );
};
