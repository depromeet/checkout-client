// 공유 확장은 앱과 따로 번들한다 — 확장이 `shareExtension=true` 로 요청하면 `index.share.js` 번들을 준다.
// https://github.com/MaxAst/expo-share-extension
const { getDefaultConfig } = require('expo/metro-config');
const { withShareExtension } = require('expo-share-extension/metro');

module.exports = withShareExtension(getDefaultConfig(__dirname));
