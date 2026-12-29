import ExpoModulesCore
import WebKit

/// 웹뷰에 든 쿠키 하나를 읽는다 — 셸이 웹 로그인으로 앱 전용 세션을 받을 때 쓴다(결정 기록 0025).
/// httpOnly 쿠키라 웹뷰 안의 스크립트는 못 읽고, 웹뷰를 띄운 앱만 쿠키 저장소에서 읽는다.
public class WebViewCookiesModule: Module {
  public func definition() -> ModuleDefinition {
    Name("WebViewCookies")

    // 쿠키 저장소는 웹뷰와 같은 메인 스레드에서 다룬다.
    // 저장소에는 카카오 등 다른 곳의 쿠키도 있어, 물어본 주소의 호스트 · 경로에 심긴 것만 준다
    AsyncFunction("get") { (url: URL, name: String, promise: Promise) in
      WKWebsiteDataStore.default().httpCookieStore.getAllCookies { cookies in
        let cookie = cookies.first {
          $0.name == name && $0.domain == url.host && $0.path == url.path
        }
        promise.resolve(cookie?.value)
      }
    }.runOnQueue(.main)
  }
}
