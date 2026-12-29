import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { designTokens } from '@checkout/shared';

const RETRY_LABEL = '다시 불러오기';

interface LoadFailureScreenProps {
  /** 다시 불러오는 중 — 버튼 글자 대신 로딩을 보이고 누를 수 없다 */
  isRetrying: boolean;
  onRetry: () => void;
}

/**
 * 앱이 웹을 아예 불러오지 못했을 때의 전체 화면 — 시안 `앱 · 화면을 불러오지 못함`(6129:12862). PRD COMMON-10.
 * 웹이 뜨지 않은 상태라 웹으로는 그릴 수 없어 RN 으로 그린다(결정 기록 0032). 인터넷이 끊긴 때와 서비스 문제를 같은 화면으로 알린다.
 */
export function LoadFailureScreen({
  isRetrying,
  onRetry,
}: LoadFailureScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <View role="alert" style={styles.message}>
        <Text role="heading" style={styles.title}>
          화면을 불러오지 못했어요
        </Text>
        <Text style={styles.description}>
          인터넷 연결을 확인하고 다시 시도해 주세요.
        </Text>
      </View>
      <View style={styles.footer}>
        <Pressable
          role="button"
          aria-label={RETRY_LABEL}
          aria-busy={isRetrying}
          aria-disabled={isRetrying}
          disabled={isRetrying}
          onPress={onRetry}
          style={({ pressed }) => [
            styles.button,
            pressed ? styles.buttonPressed : styles.buttonNormal,
          ]}
        >
          {isRetrying ? (
            <ActivityIndicator color={designTokens.colors.white} />
          ) : (
            <Text style={styles.buttonLabel}>{RETRY_LABEL}</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    backgroundColor: designTokens.colors.white,
  },
  message: {
    flex: 1,
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 32,
  },
  title: {
    ...designTokens.typography['heading-2-bold'],
    color: designTokens.colors['gray-900'],
    textAlign: 'center',
  },
  description: {
    ...designTokens.typography['body-1-reading-regular'],
    color: designTokens.colors['gray-500'],
    textAlign: 'center',
  },
  footer: { paddingHorizontal: 20, paddingVertical: 12 },
  // 웹 `Button` 의 primary Large 와 같은 모양. 글자를 키우면 버튼도 늘어난다
  button: {
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    padding: 8,
  },
  buttonNormal: {
    backgroundColor: designTokens.colors['primary-500'],
    backgroundImage: `radial-gradient(circle 72px at left bottom, ${designTokens.colors['primary-400']}, ${designTokens.colors['primary-500']})`,
  },
  buttonPressed: { backgroundColor: designTokens.colors['primary-600'] },
  buttonLabel: {
    ...designTokens.typography['body-1-normal-bold'],
    color: designTokens.colors.white,
    textAlign: 'center',
  },
});
