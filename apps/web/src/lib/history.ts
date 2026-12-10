// 화면을 떠날 때의 뒤로 가기 — 저장물 상세(`CollectionItemDetailHeader` 등)와 탭 밖 화면 머리(`BackPageHeader`)가 같이 쓴다.

/**
 * 이 탭에 같은 사이트의 앞 기록이 있는지 — 있으면 뒤로 가고, 없으면(주소로 바로 들어옴) 들어오는 화면으로 바꿔 끼운다.
 * `navigation.canGoBack` 은 같은 사이트 기록만 센다. 없는 브라우저(iOS 26.1 이하 등)는 `history.length` 로 본다 — 다른 사이트 기록까지 센다
 */
function canGoBackInApp() {
  // DOM 타입은 navigation 을 늘 있다고 보지만 iOS 26.1 이하 WebView 에는 없다
  if (typeof window.navigation !== 'undefined')
    return window.navigation.canGoBack;
  return window.history.length > 1;
}

/**
 * 화면을 떠난다 — 앞 기록이 있으면 뒤로 가서 앞 화면이 기록에 두 번 남지 않게 하고(스크롤 자리도 남는다),
 * 없으면 `fallbackHref` 로 바꿔 끼운다. `router.back()` 만 부르면 앞 기록이 없을 때 앱 밖(about:blank)으로 나간다
 */
export function goBackOrReplace(
  router: { back: () => void; replace: (href: string) => void },
  fallbackHref: string,
) {
  if (canGoBackInApp()) router.back();
  else router.replace(fallbackHref);
}
