// iOS 공유 확장의 뷰 컨트롤러(expo-share-extension 이 만든 Swift 파일)를 세 군데 고친다.
//
// 1. 시스템 시트 배경을 투명하게 한다 — 뒤의 공유한 앱이 비치고, 시트 안(RN)이 아래 카드를 직접 그린다.
//    iOS 는 공유 확장을 화면 높이의 시트로 띄우고 높이 옵션(`height` · `.medium` · `preferredContentSize` · `.overFullScreen`)을 따르지 않는다.
//    시트 배경은 확장 프로세스 안의 시스템 뷰(`UIDropShadowView` · `_UIDropShadowClippingView` · `UITransitionView`)가 칠해서,
//    확장 화면에서 위로 올라가며 배경색을 지우면 비친다(12/19 실기기 iOS 27.2.1 실험. 다른 앱 Picknic 도 같은 모양).
//    공개 속성(`backgroundColor`)만 바꾸지만 시스템 뷰 계층에 기대므로, iOS 가 구조를 바꾸면 다시 불투명한 시트로 돌아갈 수 있다(기능은 그대로).
// 2. 키보드가 뜨면 RN 화면을 키보드가 가리는 만큼 올린다 — 아래 카드가 키보드 위에 붙어 키보드와 함께 움직인다.
//    RN 은 앱 확장에서 키보드 위치를 늘 0 으로 보낸다(`RCTKeyboardObserver` 가 쓰는 `RCTKeyWindow()` 가 확장에서는 nil, RN 0.88).
//    그래서 JS 는 키보드가 떴는지만 알고 높이는 모른다. 키보드 알림은 네이티브에서 직접 받는다(12/20 실기기 · 시뮬레이터 실험 앱은 높이가 왔다).
//    화면 크기를 줄이지 않고 옮긴다(transform) — 크기를 바꾸면 RN 이 다시 배치하느라 카드가 키보드 애니메이션을 따라가지 못한다.
// 3. 저장 · 동의를 처리하는 동안과 그 결과 토스트가 끝날 때까지 끌어내려 닫지 못하게 한다 — 끌어내리기는 시스템 시트가 받아 JS 에서 막을 수 없다.
//    RN 이 그동안 배경에 다는 `nativeID`(share-overlay.tsx 의 HOLD_SHEET_ID)가 있는지 iOS 가 닫아도 되는지 물을 때마다 찾는다.
//
// Swift 파일은 expo-share-extension 의 Xcode 프로젝트 mod 가 복사한다. app.json plugins 에서 expo-share-extension 보다 앞에 둬야
// 그 뒤에 돈다(Xcode 프로젝트 mod 는 나중에 적은 플러그인부터 돈다). 라이브러리 Swift 파일이 바뀌어 고칠 자리를 못 찾으면 prebuild 를 멈춘다.
const fs = require('fs');
const path = require('path');

const { withXcodeProject } = require('expo/config-plugins');

const SWIFT_FILE = 'ShareExtensionViewController.swift';
const MARKER = '// [checkout] with-share-extension-clear-sheet';
/** 이 줄 앞에 함수를 넣는다 — 라이브러리 뷰 컨트롤러의 닫기 함수 */
const METHODS_ANCHOR = '  func close() {';
/** 이 줄 뒤에서 RN 화면이 키보드를 따라가게 한다 — RN 화면을 붙이는 줄 */
const ROOT_VIEW_ANCHOR = '      view.addSubview(reactNativeRootView)\n';
const ROOT_VIEW_PATCH = '      followKeyboard(reactNativeRootView)\n';
/** 이 `nativeID` 를 단 뷰가 있으면 끌어내려도 닫지 않는다 — share-overlay.tsx 의 HOLD_SHEET_ID 와 같게 */
const HOLD_SHEET_ID = 'share-sheet-hold';
const METHODS_PATCH = `  ${MARKER}
  // 시스템 시트 틀(확장 화면의 상위 뷰들)의 배경 · 그림자를 지운다
  private func clearSheetChrome() {
    var ancestor = view.superview
    while let current = ancestor {
      current.backgroundColor = .clear
      current.layer.shadowOpacity = 0
      ancestor = current.superview
    }
  }

  // 시트가 뜰 때 · 크기가 바뀔 때마다 다시 지운다
  override func viewDidLayoutSubviews() {
    super.viewDidLayoutSubviews()
    clearSheetChrome()
  }

  // 저장 · 동의를 처리하는 동안과 그 결과 토스트가 끝날 때까지 끌어내려도 닫지 않는다. 평소에는 시스템 시트 그대로 닫힌다
  override var isModalInPresentation: Bool {
    get { super.isModalInPresentation || viewIfLoaded.map(holdsSheet) ?? false }
    set { super.isModalInPresentation = newValue }
  }

  private func holdsSheet(_ root: UIView) -> Bool {
    if root.responds(to: NSSelectorFromString("nativeId")),
      root.value(forKey: "nativeId") as? String == "${HOLD_SHEET_ID}" { return true }
    return root.subviews.contains(where: holdsSheet)
  }

  // 키보드를 따라 움직일 RN 화면
  private weak var keyboardFollower: UIView?

  private func followKeyboard(_ rootView: UIView) {
    keyboardFollower = rootView
    NotificationCenter.default.addObserver(
      self, selector: #selector(keyboardWillChangeFrame(_:)),
      name: UIResponder.keyboardWillChangeFrameNotification, object: nil)
    NotificationCenter.default.addObserver(
      self, selector: #selector(keyboardWillHide(_:)),
      name: UIResponder.keyboardWillHideNotification, object: nil)
  }

  @objc private func keyboardWillChangeFrame(_ notification: Notification) {
    guard
      let end = (notification.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? NSValue)?.cgRectValue,
      let window = view.window
    else { return }
    // 키보드가 확장 화면 아래쪽을 가리는 만큼 — 확장 화면은 화면 맨 위가 아니라 시트 자리에서 시작한다
    let keyboard = view.convert(end, from: window.screen.coordinateSpace)
    moveKeyboardFollower(by: max(view.bounds.maxY - keyboard.minY, 0), notification)
  }

  @objc private func keyboardWillHide(_ notification: Notification) {
    moveKeyboardFollower(by: 0, notification)
  }

  // 키보드와 같은 시간 · 곡선으로 옮긴다
  private func moveKeyboardFollower(by overlap: CGFloat, _ notification: Notification) {
    guard let follower = keyboardFollower, follower.transform.ty != -overlap else { return }
    let info = notification.userInfo
    let duration = (info?[UIResponder.keyboardAnimationDurationUserInfoKey] as? Double) ?? 0.25
    let curve = (info?[UIResponder.keyboardAnimationCurveUserInfoKey] as? UInt) ?? 7
    UIView.animate(
      withDuration: duration, delay: 0, options: UIView.AnimationOptions(rawValue: curve << 16),
      animations: { follower.transform = CGAffineTransform(translationX: 0, y: -overlap) })
  }

`;

function findSwiftFile(iosRoot) {
  for (const entry of fs.readdirSync(iosRoot, { withFileTypes: true })) {
    if (!entry.isDirectory() || !entry.name.endsWith('ShareExtension'))
      continue;
    const file = path.join(iosRoot, entry.name, SWIFT_FILE);
    if (fs.existsSync(file)) return file;
  }
  throw new Error(
    `[with-share-extension-clear-sheet] ${SWIFT_FILE} 을 찾지 못했다 — app.json 에서 expo-share-extension 보다 앞에 있는지 본다`,
  );
}

module.exports = function withShareExtensionClearSheet(config) {
  return withXcodeProject(config, (nextConfig) => {
    const file = findSwiftFile(nextConfig.modRequest.platformProjectRoot);
    const source = fs.readFileSync(file, 'utf8');
    if (source.includes(MARKER)) return nextConfig;
    for (const anchor of [METHODS_ANCHOR, ROOT_VIEW_ANCHOR]) {
      if (!source.includes(anchor)) {
        throw new Error(
          `[with-share-extension-clear-sheet] ${SWIFT_FILE} 에서 "${anchor.trim()}" 을 찾지 못했다 — 라이브러리 버전이 바뀌었는지 본다`,
        );
      }
    }
    const patched = source
      .replace(METHODS_ANCHOR, METHODS_PATCH + METHODS_ANCHOR)
      .replace(ROOT_VIEW_ANCHOR, ROOT_VIEW_ANCHOR + ROOT_VIEW_PATCH);
    fs.writeFileSync(file, patched);
    return nextConfig;
  });
};
