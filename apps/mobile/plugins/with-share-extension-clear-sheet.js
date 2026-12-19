// iOS 공유 확장의 시스템 시트 배경을 투명하게 한다 — 뒤의 공유한 앱이 비치고, 시트 안(RN)이 아래 카드를 직접 그린다.
// iOS 는 공유 확장을 화면 높이의 시트로 띄우고 높이 옵션(`height` · `.medium` · `preferredContentSize` · `.overFullScreen`)을 따르지 않는다.
// 시트 배경은 확장 프로세스 안의 시스템 뷰(`UIDropShadowView` · `_UIDropShadowClippingView` · `UITransitionView`)가 칠해서,
// 확장 화면에서 위로 올라가며 배경색을 지우면 비친다(12/19 실기기 iOS 27.2.1 실험. 다른 앱 Picknic 도 같은 모양).
// 공개 속성(`backgroundColor`)만 바꾸지만 시스템 뷰 계층에 기대므로, iOS 가 구조를 바꾸면 다시 불투명한 시트로 돌아갈 수 있다(기능은 그대로).
//
// Swift 파일은 expo-share-extension 의 Xcode 프로젝트 mod 가 복사한다. app.json plugins 에서 expo-share-extension 보다 앞에 둬야
// 그 뒤에 돈다(Xcode 프로젝트 mod 는 나중에 적은 플러그인부터 돈다). 라이브러리 Swift 파일이 바뀌어 고칠 자리를 못 찾으면 prebuild 를 멈춘다.
const fs = require('fs');
const path = require('path');

const { withXcodeProject } = require('expo/config-plugins');

const SWIFT_FILE = 'ShareExtensionViewController.swift';
const MARKER = '// [checkout] with-share-extension-clear-sheet';
/** 이 줄 앞에 넣는다 — 라이브러리 뷰 컨트롤러의 닫기 함수 */
const ANCHOR = '  func close() {';
const PATCH = `  ${MARKER}
  // 시스템 시트 틀(확장 화면의 상위 뷰들)의 배경 · 그림자를 지운다. 끌어서 닫기는 시스템 시트 그대로 둔다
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
    if (!source.includes(ANCHOR)) {
      throw new Error(
        `[with-share-extension-clear-sheet] ${SWIFT_FILE} 에서 "${ANCHOR.trim()}" 을 찾지 못했다 — 라이브러리 버전이 바뀌었는지 본다`,
      );
    }
    fs.writeFileSync(file, source.replace(ANCHOR, PATCH + ANCHOR));
    return nextConfig;
  });
};
