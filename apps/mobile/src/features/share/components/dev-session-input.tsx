import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { designTokens } from '@checkout/shared';

import { ShareButton } from '@/features/share/components/share-button';
import { SHARE_FONT_SCALING } from '@/features/share/components/share-font-scaling';
import { ApiError } from '@/lib/api/api-error';
import { startAppSession } from '@/lib/app-session/app-session';

interface DevSessionInputProps {
  /** 세션을 넣었을 때 — 공유 시트가 다시 확인한다 */
  onStarted: () => void;
}

/**
 * 어디서 실패했는지 — 서버 거절(401) · 응답 모양 · 키체인 쓰기 등을 가르려고 보인다. 토큰 값은 담지 않는다
 * (ApiError 메시지는 갈래 · 주소 · 상태만, 재발급 토큰은 본문으로만 보낸다).
 */
function describeError(error: unknown): string {
  if (error instanceof ApiError)
    return `${error.message} ${error.code === null ? '' : error.code}`;
  if (error instanceof Error) return `${error.name}: ${error.message}`;
  return 'unknown';
}

/**
 * dev 빌드에서 로그인 안내 제목을 길게 누르면 나타난다 — 앱 세션이 없을 때 시험용 리프레시 토큰을 붙여 넣어 세션을 시작한다.
 * 지금은 앱이 세션을 넣는 곳이 없어서(셸이 카카오 두 번째 인가로 받는 부분은 아직 없다) 확장을 시험하려면 이 길이 필요하다.
 * 토큰을 환경 변수(`EXPO_PUBLIC_`)로 넣지 않는 이유: 그 값은 번들에 그대로 들어간다(팀 보안 규칙).
 * 셸이 세션을 넣게 되면 이 파일을 지운다. 문구는 개발자만 보므로 시안 대상이 아니다.
 */
export function DevSessionInput({ onStarted }: DevSessionInputProps) {
  const [token, setToken] = useState('');
  const [status, setStatus] = useState<'idle' | 'starting' | 'failed'>('idle');
  const [failure, setFailure] = useState('');

  const handleStart = () => {
    setStatus('starting');
    startAppSession(token.trim())
      .then(onStarted)
      .catch((error: unknown) => {
        setFailure(describeError(error));
        setStatus('failed');
      });
  };

  return (
    <View style={styles.root}>
      <Text allowFontScaling={SHARE_FONT_SCALING} style={styles.label}>
        [dev] 시험용 리프레시 토큰
      </Text>
      <TextInput
        accessibilityLabel="시험용 리프레시 토큰"
        allowFontScaling={SHARE_FONT_SCALING}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardAppearance="light"
        onChangeText={setToken}
        placeholder="checkout_refresh 쿠키 값"
        placeholderTextColor={designTokens.colors['gray-500']}
        secureTextEntry
        style={styles.input}
        value={token}
      />
      {status === 'failed' && (
        <Text allowFontScaling={SHARE_FONT_SCALING} style={styles.error}>
          세션을 넣지 못했어요 — 토큰이 맞는지, 서버 주소(EXPO_PUBLIC_API_URL)가
          맞는지 확인하세요.{'\n'}
          {failure}
        </Text>
      )}
      <ShareButton
        disabled={token.trim() === '' || status === 'starting'}
        label="세션 넣기"
        leading={null}
        onPress={handleStart}
        size="large"
        variant="secondary"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    marginTop: 24,
    gap: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderColor: designTokens.colors['gray-100'],
  },
  label: {
    ...designTokens.typography['label-2-regular'],
    color: designTokens.colors['gray-500'],
  },
  input: {
    padding: 12,
    borderRadius: 12,
    borderWidth: designTokens.borderWidth['field-border'],
    borderColor: designTokens.colors['gray-100'],
    ...designTokens.typography['body-2-normal-regular'],
    color: designTokens.colors['gray-900'],
  },
  error: {
    ...designTokens.typography['label-2-regular'],
    color: designTokens.colors['foreground-negative-primary'],
  },
});
