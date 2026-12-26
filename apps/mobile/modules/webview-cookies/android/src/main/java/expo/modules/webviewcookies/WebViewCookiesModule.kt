package expo.modules.webviewcookies

import android.webkit.CookieManager
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** 웹뷰 쿠키를 다룬다. CookieManager 는 웹뷰와 같은 메인 스레드에서 다룬다 */
class WebViewCookiesModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("WebViewCookies")

    // 쿠키 하나를 읽는다 — 셸이 웹 로그인으로 앱 전용 세션을 받을 때 쓴다(결정 기록 0025).
    // 그 주소에 실리는 쿠키만 `a=1; b=2` 로 오고, 스크립트가 못 읽는 httpOnly 쿠키도 들어 있다
    AsyncFunction("get") { url: String, name: String ->
      CookieManager.getInstance().getCookie(url)
        ?.split("; ")
        ?.firstOrNull { it.startsWith("$name=") }
        ?.substringAfter('=')
    }.runOnQueue(Queues.MAIN)

    // 디스크에 바로 쓴다 — 셸이 백그라운드로 갈 때 부른다(#337).
    // react-native-webview 14.0.1 은 페이지 로드가 끝날 때(onPageFinished)만 flush 해서,
    // 그 뒤 fetch 재발급으로 바뀐 리프레시 쿠키는 웹뷰가 스스로 쓸 때까지(약 30초) 메모리에만 있다.
    AsyncFunction("flush") {
      CookieManager.getInstance().flush()
    }.runOnQueue(Queues.MAIN)
  }
}
