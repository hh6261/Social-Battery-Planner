import { useEffect, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Platform, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { listMoods, type MoodOption } from '@/db/checkIns';
import { useCheckInDraft } from '@/features/checkin/CheckInDraft';
import EditEmotions from '@/features/checkin/EditEmotions';
import EmotionList from '@/features/checkin/EmotionList';
import EmotionWheel, { type EmotionItem } from '@/features/checkin/EmotionWheel';
import { moodLabel } from '@/features/checkin/moodLabel';
import { useStepNext } from '@/features/checkin/navigation';
import StepScreen from '@/features/checkin/StepScreen';
import { useScreenReaderEnabled } from '@/features/checkin/useScreenReaderEnabled';
import { makeStyles, useTheme } from '@/theme/ThemeProvider';

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; moods: MoodOption[] };

// iOS ignores accessibilityLiveRegion, so announce there explicitly.
function announceOnIOS(message: string) {
  if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(message);
}

export default function MoodStep() {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const { draft, update } = useCheckInDraft();
  const { fromConfirm, goNext } = useStepNext('/checkin/activity');
  const screenReader = useScreenReaderEnabled();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0); // goes up by 1 each time the user taps "Try again"
  // null = follow the screen reader setting; true/false = the user's own choice.
  const [listChoice, setListChoice] = useState<boolean | null>(null);
  const showList = listChoice ?? screenReader;
  // "Edit emotions": choose which emotions appear and add your own (finding H-02 / UT-2).
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listMoods()
      .then((moods) => {
        if (!cancelled) setState({ status: 'ready', moods });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true; // ignore an answer that arrives after the screen is gone
    };
  }, [attempt]);

  useEffect(() => {
    if (state.status === 'error') announceOnIOS(t('checkin.mood.error'));
  }, [state.status, t]);

  const retry = () => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  };
  // Reload quietly after an edit, so the panel does not flash a loading state.
  const reload = () => setAttempt((n) => n + 1);

  const items: EmotionItem[] =
    state.status === 'ready'
      ? state.moods
          .filter((m) => m.onWheel)
          .map((m) => ({ key: m.key, label: moodLabel(t, m.key, m.isCustom ? m.label : undefined) }))
      : [];

  const selected = draft.moods;
  // While the list is loading or failed, trust the draft so earlier choices still count.
  const count =
    state.status === 'ready'
      ? selected.filter((k) => items.some((i) => i.key === k)).length
      : selected.length;

  const hide = (key: string) => update({ moods: selected.filter((k) => k !== key) });
  const select = (key: string) => {
    if (!selected.includes(key)) update({ moods: [...selected, key] });
  };

  const toggle = (key: string) => {
    const moods = selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key];
    update({ moods });
    announceOnIOS(t('checkin.mood.selectedCount', { count: moods.length }));
  };

  const next = goNext;
  const skip = () => {
    update({ moods: [] });
    goNext();
  };

  return (
    <StepScreen
      step={2}
      title={t('checkin.mood.question')}
      hint={t('checkin.mood.hint')}
      onNext={next}
      nextDisabled={count === 0}
      onSkip={skip}
      nextLabel={fromConfirm ? t('checkin.done') : undefined}
    >
      {state.status === 'loading' && (
        <View style={styles.row} accessible>
          <ActivityIndicator color={theme.colors.ink} />
          <AppText>{t('checkin.mood.loading')}</AppText>
        </View>
      )}

      {state.status === 'error' && (
        <View style={styles.column}>
          <AppText accessibilityRole="alert" accessibilityLiveRegion="assertive" color="error">
            {t('checkin.mood.error')}
          </AppText>
          <Button variant="outline" size="md" label={t('checkin.retry')} onPress={retry} />
        </View>
      )}

      {state.status === 'ready' && (
        <View style={styles.buttons}>
          {/* A normal button, so Switch Control, Voice Control and keyboard users can reach the list. */}
          {!editing && items.length > 0 && (
            <Button
              variant="outline"
              size="md"
              label={showList ? t('checkin.mood.showWheel') : t('checkin.mood.showList')}
              onPress={() => setListChoice(!showList)}
            />
          )}
          <Button
            variant={editing ? 'primary' : 'outline'}
            size="md"
            label={editing ? t('checkin.mood.editDone') : t('checkin.mood.edit')}
            onPress={() => setEditing(!editing)}
          />
        </View>
      )}

      {state.status === 'ready' && editing && (
        <EditEmotions moods={state.moods} onChanged={reload} onHidden={hide} onAdded={select} />
      )}

      {state.status === 'ready' && !editing && items.length === 0 && <AppText>{t('checkin.mood.empty')}</AppText>}

      {state.status === 'ready' && !editing && items.length > 0 && (
        <>
          {showList ? (
            <EmotionList items={items} selected={selected} onToggle={toggle} />
          ) : (
            <EmotionWheel items={items} selected={selected} onToggle={toggle} />
          )}
          <AppText variant="label" align="center" accessibilityLiveRegion="polite">
            {t('checkin.mood.selectedCount', { count })}
          </AppText>
        </>
      )}
    </StepScreen>
  );
}

const useStyles = makeStyles((t) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs },
  column: { gap: t.spacing.sm },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm },
}));
