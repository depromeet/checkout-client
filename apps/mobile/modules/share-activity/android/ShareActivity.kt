package dev.checkout.share

import android.content.ContentResolver
import android.content.Intent
import android.content.pm.ActivityInfo
import android.net.Uri
import android.os.Build
import android.os.Bundle
import androidx.core.content.IntentCompat
import androidx.lifecycle.Lifecycle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import expo.modules.ReactActivityDelegateWrapper

// 공유 시트 — config plugin 이 이 파일을 수정 없이 복사한다(결정 기록 0027).
class ShareActivity : ReactActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    // 안드로이드 8.0(API 26)은 창이 투명한 화면의 방향을 고정하면 앱을 죽인다 — 그 버전만 공유한 앱의 방향을 따른다
    if (Build.VERSION.SDK_INT != Build.VERSION_CODES.O) {
      requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
    }
    super.onCreate(null)
  }

  override fun getMainComponentName(): String = "shareExtension"

  override fun createReactActivityDelegate(): ReactActivityDelegate {
    val activity = this
    return ReactActivityDelegateWrapper(
      this,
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
    if (intent?.action != Intent.ACTION_SEND) return@apply
    val file = sharedFile(intent)
    if (file != null) {
      putStringArray("files", arrayOf(file.toString()))
    } else {
      // 두 값 모두 꾸민 글(CharSequence)일 수 있어 getStringExtra 로 읽으면 없는 것이 된다
      intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.let { putString("text", it.toString()) }
      intent.getCharSequenceExtra(Intent.EXTRA_SUBJECT)?.let { putString("subject", it.toString()) }
    }
  }

  // 공유받은 파일(카카오톡 대화 내보내기) — 없으면 null.
  // 글로 공유하는 앱이 링크에 미리보기 그림을 함께 실을 수 있어, 글로 온 것은 파일도 글일 때만 파일로 본다.
  // 다른 앱이 우리 앱 안의 파일을 가리키지 못하게 content 주소만 받는다
  private fun sharedFile(intent: Intent): Uri? {
    val uri = IntentCompat.getParcelableExtra(intent, Intent.EXTRA_STREAM, Uri::class.java) ?: return null
    if (uri.scheme != ContentResolver.SCHEME_CONTENT) return null
    val isText = intent.type?.startsWith("text/") == true
    return if (isText && contentResolver.getType(uri)?.startsWith("text/") != true) null else uri
  }
}
