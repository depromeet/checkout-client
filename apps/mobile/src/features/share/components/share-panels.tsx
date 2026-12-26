import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Keyboard,
  StyleSheet,
  View,
} from 'react-native';

import { designTokens } from '@checkout/shared';

import { ConsentNotice } from '@/features/share/components/consent-notice';
import {
  ShareButton,
  type ShareButtonFace,
} from '@/features/share/components/share-button';
import { ShareButtonRow } from '@/features/share/components/share-button-row';
import { ShareForm } from '@/features/share/components/share-form';
import { SheetFooter } from '@/features/share/components/sheet-footer';
import { SHARE_COPY } from '@/features/share/share-messages';
import { usePanelMotion } from '@/features/share/use-panel-motion';
import {
  isRequestPending,
  isRetryableSaveFailure,
  isSaveDisabled,
  type LinkPreview,
  type SharePanel,
  sharePanelOf,
  type ShareSheetState,
  shareToastOf,
  urlInputError,
} from '@/features/share/utils';

interface SharePanelsProps {
  preview: LinkPreview;
  state: ShareSheetState;
  onSave: (url: string, memo: string) => void;
  onAgree: () => void;
  /** [취소] — 담지 않고 시트를 닫는다 */
  onCancel: () => void;
}

const PANEL_TITLE: Record<SharePanel, string> = {
  form: SHARE_COPY.title,
  consent: SHARE_COPY.consentTitle,
};

/**
 * 담기 화면과 외부 AI 전송 동의 안내를 한 시트에서 번갈아 보인다(IMPORT-07).
 * 두 내용은 늘 함께 그려 두고 하나만 보인다 — 동의하고 돌아와도 쓰던 메모가 남고, 바꾸기 전에 다음 내용의 높이를 안다.
 * 버튼 줄은 자리를 지키고 오른쪽 버튼의 글자만 바뀐다.
 */
export function SharePanels({
  preview,
  state,
  onSave,
  onAgree,
  onCancel,
}: SharePanelsProps) {
  const [memo, setMemo] = useState('');
  const panel = sharePanelOf(state);
  const motion = usePanelMotion(panel);

  // 시트가 그대로라 화면 읽기 사용자는 내용이 바뀐 것을 알 수 없다 — 바뀐 제목을 읽어 준다
  const announcedRef = useRef(panel);
  useEffect(() => {
    if (announcedRef.current === panel) return;
    announcedRef.current = panel;
    AccessibilityInfo.announceForAccessibility(PANEL_TITLE[panel]);
  }, [panel]);

  // 시트가 다 내려갈 때까지 저장 중 모양을 유지한다.
  const saving = state.kind === 'saving' || shareToastOf(state) !== null;
  // 저장하는 동안은 끄지 않고 `busy` 로 막는다 — 버튼 색은 그대로 두고 글자 대신 로딩만 보인다(시안 '담는 중')
  const saveDisabled =
    !saving &&
    (state.kind !== 'ready' ||
      isSaveDisabled(preview.link, memo, false) ||
      urlInputError(preview.link) !== null);

  const contents: Record<SharePanel, ReactNode> = {
    form: (
      <ShareForm
        memo={memo}
        onChangeMemo={setMemo}
        preview={preview}
        state={state}
      />
    ),
    consent: (
      <ConsentNotice
        failed={state.kind === 'consentRequired' && state.phase === 'failed'}
      />
    ),
  };

  const saveLabel = isRetryableSaveFailure(state)
    ? SHARE_COPY.retrySave
    : SHARE_COPY.save;
  const faces: Record<SharePanel, ShareButtonFace> = {
    form: {
      label: saving ? SHARE_COPY.saving : saveLabel,
      leading:
        state.kind === 'checking' ? (
          <ActivityIndicator
            // aria-label 로 바꾸지 않는다 — RN 0.88 의 ActivityIndicator 는 props 를 View 가 아니라 네이티브 컴포넌트에 그대로 넘겨 aria-label 이 accessibilityLabel 로 바뀌지 않고, 네이티브는 accessibilityLabel 만 읽는다(M-12)
            accessibilityLabel={SHARE_COPY.checking}
            color={designTokens.colors['gray-200']}
          />
        ) : null,
      // 저장하다 막혀 동의 안내로 바뀔 때도 앞 글자는 로딩이던 그대로 사라진다
      busy:
        saving ||
        (state.kind === 'consentRequired' && state.pendingMemo !== null),
    },
    consent: {
      label:
        state.kind === 'consentRequired' && state.pendingMemo === null
          ? SHARE_COPY.agreeAndContinue
          : SHARE_COPY.agreeAndSave,
      leading: null,
      // 동의가 끝나 담기 화면으로 바뀔 때도 앞 글자는 로딩이던 그대로 사라진다
      busy: state.kind !== 'consentRequired' || state.phase === 'submitting',
    },
  };

  const handleSubmit = () => {
    Keyboard.dismiss();
    if (panel === 'consent') onAgree();
    else onSave(preview.link, memo);
  };

  return (
    <>
      <Animated.View
        style={[
          styles.viewport,
          motion.height !== null && { height: motion.height },
        ]}
      >
        {(['form', 'consent'] as const).map((target) => (
          <Animated.View
            aria-hidden={target !== panel}
            key={target}
            onLayout={motion.measure(target)}
            pointerEvents={
              target === panel && motion.from === null ? 'auto' : 'none'
            }
            style={[
              target === panel && motion.from === null
                ? styles.settled
                : styles.stacked,
              { opacity: motion.opacityOf(target) },
            ]}
          >
            {contents[target]}
          </Animated.View>
        ))}
      </Animated.View>
      {/* 바뀌는 동안 또 누르면 같은 자리에 나타난 [담기]가 눌린다 */}
      <View pointerEvents={motion.from === null ? 'auto' : 'none'}>
        <SheetFooter>
          <ShareButtonRow>
            <ShareButton
              disabled={saving || isRequestPending(state)}
              label={SHARE_COPY.cancel}
              leading={null}
              onPress={onCancel}
              size="large"
              variant="secondary"
            />
            <ShareButton
              {...faces[panel]}
              disabled={panel === 'form' && saveDisabled}
              onPress={handleSubmit}
              size="large"
              swap={
                motion.from === null
                  ? null
                  : {
                      from: faces[motion.from],
                      fromOpacity: motion.opacityOf(motion.from),
                      toOpacity: motion.opacityOf(panel),
                    }
              }
              variant="primary"
            />
          </ShareButtonRow>
        </SheetFooter>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  viewport: { flexShrink: 1, overflow: 'hidden' },
  settled: { flexShrink: 1 },
  /** 숨은 내용과 바뀌는 중인 내용 — 같은 시작점에 겹쳐 두고 제 높이를 잰다 */
  stacked: { position: 'absolute', top: 0, left: 0, right: 0 },
});
