// 안드로이드 공유 시트 — 다른 앱의 공유하기에서 CheckOut 을 고르면, 앱으로 넘어가지 않고 창이 투명한 Activity 가 그 앱 위에 뜬다(결정 기록 0027).
// 화면은 iOS 공유 확장과 같은 React Native 컴포넌트(`shareExtension`, src/features/share/register-share-sheet.android.ts)를 앱 번들에서 그린다.
// - 매니페스트: ShareActivity + SEND text/plain 받기
// - 스타일: 창 배경을 투명하게 — 딤과 시트는 JS(components/android-share-sheet.tsx)가 그린다
// - ShareActivity.kt: 공유받은 글(EXTRA_TEXT) · 제목(EXTRA_SUBJECT)을 initialProps `text` · `subject` 로 넘기고, JS 의 BackHandler.exitApp() 을 finish() 로 받는다.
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

const ACTIVITY_NAME = '.ShareActivity';
const THEME_NAME = 'Theme.CheckOutShare';
/** JS 에 등록한 컴포넌트 이름 — iOS 공유 확장(index.share.js)과 같다 */
const COMPONENT_NAME = 'shareExtension';

function withShareActivityManifest(config) {
  return withAndroidManifest(config, (nextConfig) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(
      nextConfig.modResults,
    );
    const activities = (app.activity ?? []).filter(
      (activity) => activity.$['android:name'] !== ACTIVITY_NAME,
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
          data: [{ $: { 'android:mimeType': 'text/plain' } }],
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

function shareActivitySource(packageName) {
  return `package ${packageName}

import android.content.Intent
import android.content.pm.ActivityInfo
import android.os.Build
import android.os.Bundle
import androidx.lifecycle.Lifecycle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import expo.modules.ReactActivityDelegateWrapper

// 공유 시트 — apps/mobile/plugins/with-android-share-activity.js 가 만든다. 손으로 고치지 않는다.
class ShareActivity : ReactActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    // 안드로이드 8.0(API 26)은 창이 투명한 화면의 방향을 고정하면 앱을 죽인다 — 그 버전만 공유한 앱의 방향을 따른다
    if (Build.VERSION.SDK_INT != Build.VERSION_CODES.O) {
      requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
    }
    super.onCreate(null)
  }

  override fun getMainComponentName(): String = "${COMPONENT_NAME}"

  override fun createReactActivityDelegate(): ReactActivityDelegate {
    val activity = this
    return ReactActivityDelegateWrapper(
      this,
      BuildConfig.IS_NEW_ARCHITECTURE_ENABLED,
      object : DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled) {
        override fun getLaunchOptions(): Bundle = sharedProps(activity.intent)

        // 앱이 켜져 있으면 앱과 React Native 하나를 같이 쓴다 — 시트가 뜨고 닫힌 것이 앱의 일로 전해지지 않게 아래 셋을 바꾼다(결정 기록 0027)

        // 화면 분할로 앱이 옆에 떠 있으면 '지금 화면'은 앱으로 두고, 뒤로 가기의 기본 동작(시트 닫기)만 시트가 받는다.
        // 시트를 지금 화면으로 두면 앱이 멈출 때 React Native 가 "지금 화면이 아니다"라며 앱을 죽인다
        override fun onResume() {
          val app = hostApp()
          if (app != null && isOnScreen(app)) reactHost?.onHostResume(app, activity) else super.onResume()
        }

        override fun onPause() {
          val app = hostApp()
          if (app == null) super.onPause() else if (isOnScreen(app)) reactHost?.onHostResume(app, app)
        }

        // super 는 앱 전체가 끝났다고 알려 뒤에 켜져 있는 앱의 웹뷰까지 없앤다(흰 화면) — 시트 화면만 내린다
        override fun onDestroy() {
          reactDelegate?.unloadApp()
        }

        // React Native 가 '지금 화면'으로 아는 앱 화면. 이 시트이거나 없으면 null
        private fun hostApp(): ReactActivity? =
          (reactHost?.currentReactContext?.currentActivity as? ReactActivity)?.takeIf { it !== activity }

        private fun isOnScreen(app: ReactActivity): Boolean = app.lifecycle.currentState == Lifecycle.State.RESUMED
      })
  }

  // JS 의 BackHandler.exitApp() 과 뒤로 가기가 여기로 온다 — 공유 시트만 닫고 공유한 앱으로 돌아간다
  override fun invokeDefaultOnBackPressed() {
    finish()
  }

  private fun sharedProps(intent: Intent?): Bundle = Bundle().apply {
    if (intent?.action == Intent.ACTION_SEND && intent.type?.startsWith("text/") == true) {
      // 두 값 모두 꾸민 글(CharSequence)일 수 있어 getStringExtra 로 읽으면 없는 것이 된다
      intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.let { putString("text", it.toString()) }
      intent.getCharSequenceExtra(Intent.EXTRA_SUBJECT)?.let { putString("subject", it.toString()) }
    }
  }
}
`;
}

function withShareActivitySource(config) {
  return withDangerousMod(config, [
    'android',
    (nextConfig) => {
      const packageName = nextConfig.android?.package;
      if (!packageName) {
        throw new Error('app.json 의 android.package 가 없습니다');
      }
      const dir = path.join(
        nextConfig.modRequest.platformProjectRoot,
        'app/src/main/java',
        ...packageName.split('.'),
      );
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        path.join(dir, 'ShareActivity.kt'),
        shareActivitySource(packageName),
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
