import { type ReactNode, useEffect } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { InitialProps } from 'expo-share-extension';

import { DevSessionInput } from '@/features/share/components/dev-session-input';
import { ShareButton } from '@/features/share/components/share-button';
import { SHARE_COLORS } from '@/features/share/components/share-colors';
import { ShareForm } from '@/features/share/components/share-form';
import { ShareNotice } from '@/features/share/components/share-notice';
import { BLOCKED_COPY, SHARE_COPY } from '@/features/share/share-messages';
import { useShareFlow } from '@/features/share/use-share-flow';

/** 새로 담은 뒤 시트가 저절로 닫히기까지 — 임시 값, 시안에서 정한다 */
const AUTO_CLOSE_MS = 1_000;

/**
 * 공유 시트(공유 확장의 첫 화면) — 다른 앱에서 공유하기로 CheckOut 을 고르면 뜬다.
 * 흐름은 `useShareFlow` 가 정하고 여기서는 상태마다 그리기만 한다. 시안이 나오면 `components/` 와 문구만 다시 그린다.
 */
export function ShareSheet(props: InitialProps) {
  const { state, save, recheck, openApp, close } = useShareFlow(props);
  const saved = state.kind === 'saved';

  // 새로 담았으면 결과를 읽어 주고 잠시 뒤 닫는다. 화면 읽기 프로그램을 쓰면 닫지 않는다 — 다 듣기 전에 사라지지 않게
  useEffect(() => {
    if (!saved) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    AccessibilityInfo.announceForAccessibility(SHARE_COPY.saved);
    void AccessibilityInfo.isScreenReaderEnabled().then((enabled) => {
      if (active && !enabled) timer = setTimeout(close, AUTO_CLOSE_MS);
    });
    return () => {
      active = false;
      if (timer !== null) clearTimeout(timer);
    };
  }, [saved, close]);

  const closeButton = (
    <ShareButton
      disabled={false}
      label={SHARE_COPY.close}
      leading={null}
      onPress={close}
      variant="secondary"
    />
  );

  let body: ReactNode;
  switch (state.kind) {
    case 'checking':
      body = (
        <ActivityIndicator
          accessibilityLabel={SHARE_COPY.checking}
          color={SHARE_COLORS.subText}
          style={styles.checking}
        />
      );
      break;
    case 'noLink':
      body = (
        <ShareNotice detail={null} message={SHARE_COPY.noLink}>
          {closeButton}
        </ShareNotice>
      );
      break;
    case 'blocked':
      body = (
        <>
          <ShareNotice detail={null} message={BLOCKED_COPY[state.reason]}>
            <ShareButton
              disabled={false}
              label={SHARE_COPY.openApp}
              leading={null}
              onPress={openApp}
              variant="primary"
            />
            {closeButton}
          </ShareNotice>
          {__DEV__ && state.reason === 'signedOut' && (
            <DevSessionInput onStarted={recheck} />
          )}
        </>
      );
      break;
    case 'ready':
    case 'saving':
    case 'limitReached':
      body = <ShareForm onSave={save} state={state} />;
      break;
    case 'saved':
      body = (
        <ShareNotice detail={state.item.title} message={SHARE_COPY.saved}>
          {closeButton}
        </ShareNotice>
      );
      break;
    case 'duplicate':
      body = (
        <ShareNotice detail={state.item.title} message={SHARE_COPY.duplicate}>
          {closeButton}
        </ShareNotice>
      );
      break;
    case 'invalidLink':
      body = (
        <ShareNotice detail={null} message={SHARE_COPY[state.reason]}>
          {closeButton}
        </ShareNotice>
      );
      break;
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.title}>
            {SHARE_COPY.title}
          </Text>
          <Pressable
            accessibilityLabel={SHARE_COPY.close}
            accessibilityRole="button"
            hitSlop={12}
            onPress={close}
          >
            <Text style={styles.headerClose}>{SHARE_COPY.close}</Text>
          </Pressable>
        </View>
        {body}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SHARE_COLORS.background },
  content: { padding: 20, paddingTop: 24, gap: 20 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { fontSize: 18, fontWeight: '700', color: SHARE_COLORS.text },
  headerClose: { fontSize: 16, color: SHARE_COLORS.subText },
  checking: { paddingVertical: 48 },
});
