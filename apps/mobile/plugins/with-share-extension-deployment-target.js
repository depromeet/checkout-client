// 공유 확장 타깃의 최소 iOS 를 앱과 같게(16.4) 올린다.
// expo-share-extension 6.0.0-beta 는 확장 타깃을 만들 때 IPHONEOS_DEPLOYMENT_TARGET 을 15.1 로 박아 두고 바꿀 옵션이 없다.
// Expo SDK 58 모듈은 16.4 이상을 요구해서, 그대로 두면 확장 타깃 빌드가 깨진다(2026-12-17 시뮬레이터 빌드로 확인).
// app.json plugins 에서 expo-share-extension 보다 앞에 둔다 — Xcode 프로젝트 mod 는 나중에 적은 플러그인부터 돌아서,
// 앞에 둬야 확장 타깃이 생긴 뒤에 이 플러그인이 돈다.
// 라이브러리가 확장 최소 iOS 를 스스로 맞추게 되면 이 파일을 지운다.
const { withXcodeProject } = require('expo/config-plugins');

/** 라이브러리가 확장 타깃을 `<앱 이름>ShareExtension` 으로 짓는다 — app.json `name` 이 바뀌어도 맞게 끝부분만 본다 */
const EXTENSION_INFO_PLIST = 'ShareExtension/Info.plist';
/** Expo SDK 58 이 요구하는 최소 iOS */
const DEPLOYMENT_TARGET = '16.4';

module.exports = function withShareExtensionDeploymentTarget(config) {
  return withXcodeProject(config, (nextConfig) => {
    const buildConfigurations =
      nextConfig.modResults.pbxXCBuildConfigurationSection();
    for (const entry of Object.values(buildConfigurations)) {
      // 섹션에는 빌드 설정 말고 주석 문자열도 섞여 있다
      if (typeof entry !== 'object' || entry.buildSettings === undefined)
        continue;
      const infoPlist = String(entry.buildSettings.INFOPLIST_FILE ?? '');
      if (!infoPlist.includes(EXTENSION_INFO_PLIST)) continue;
      entry.buildSettings.IPHONEOS_DEPLOYMENT_TARGET = DEPLOYMENT_TARGET;
    }
    return nextConfig;
  });
};
