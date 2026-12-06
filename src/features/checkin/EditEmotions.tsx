import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { TextField } from '@/components/TextField';
import { addCustomMood, type MoodOption, setMoodOnWheel } from '@/db/checkIns';
import { makeStyles } from '@/theme/ThemeProvider';
import { moodLabel } from './moodLabel';

/** More slices than this no longer fit their labels on a phone-sized wheel. */
export const MAX_ON_WHEEL = 12;
/** A wheel needs at least two slices. */
export const MIN_ON_WHEEL = 2;
const MAX_LENGTH = 24;

type Props = {
  moods: MoodOption[];
  /** Reload the moods after a change. */
  onChanged: () => void;
  /** An emotion was hidden: drop it from the current check-in too. */
  onHidden: (key: string) => void;
  /** An emotion was added: select it in the current check-in. */
  onAdded: (key: string) => void;
};

/** "Edit emotions" panel of the mood step: choose which emotions appear, and add your own. */
export default function EditEmotions({ moods, onChanged, onHidden, onAdded }: Props) {
  const { t } = useTranslation();
  const styles = useStyles();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const shown = moods.filter((m) => m.onWheel).length;

  const toggle = async (mood: MoodOption, show: boolean) => {
    if (busy) return;
    if (show && shown >= MAX_ON_WHEEL) {
      setError(t('checkin.mood.tooMany', { max: MAX_ON_WHEEL }));
      return;
    }
    if (!show && shown <= MIN_ON_WHEEL) {
      setError(t('checkin.mood.tooFew', { min: MIN_ON_WHEEL }));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await setMoodOnWheel(mood.key, show);
      if (!show) onHidden(mood.key);
      onChanged();
    } catch {
      setError(t('checkin.mood.saveError'));
    } finally {
      setBusy(false);
    }
  };

  const add = async () => {
    const label = text.trim();
    if (!label || busy) return;
    // Typing an emotion that already exists (in the user's language) shows it instead of a duplicate.
    const existing = moods.find(
      (m) => moodLabel(t, m.key, m.isCustom ? m.label : undefined).toLocaleLowerCase() === label.toLocaleLowerCase()
    );
    if (existing?.onWheel) {
      setError(t('checkin.mood.exists'));
      return;
    }
    if (shown >= MAX_ON_WHEEL) {
      setError(t('checkin.mood.tooMany', { max: MAX_ON_WHEEL }));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      let key: string | null;
      if (existing) {
        await setMoodOnWheel(existing.key, true);
        key = existing.key;
      } else {
        key = await addCustomMood(label);
      }
      if (key) {
        setText('');
        onAdded(key);
        onChanged();
      } else {
        setError(t('checkin.mood.exists'));
      }
    } catch {
      setError(t('checkin.mood.saveError'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <AppText variant="body" color="muted">
        {t('checkin.mood.editHint', { max: MAX_ON_WHEEL })}
      </AppText>

      <View style={styles.list}>
        {moods.map((m) => {
          const label = moodLabel(t, m.key, m.isCustom ? m.label : undefined);
          return (
            <Checkbox
              key={m.key}
              checked={m.onWheel}
              onChange={(next) => void toggle(m, next)}
              label={label}
              accessibilityLabel={t('checkin.mood.showOnWheel', { label })}
            />
          );
        })}
      </View>

      <TextField
        label={t('checkin.mood.addLabel')}
        placeholder={t('checkin.mood.addPlaceholder')}
        value={text}
        onChangeText={(value: string) => {
          setText(value);
          setError(null);
        }}
        maxLength={MAX_LENGTH}
        returnKeyType="done"
        onSubmitEditing={() => void add()}
      />
      <Button
        variant="outline"
        size="md"
        label={t('checkin.mood.add')}
        onPress={() => void add()}
        disabled={!text.trim()}
        loading={busy}
        style={styles.addButton}
      />

      {error ? (
        <AppText color="error" accessibilityRole="alert" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  wrap: { gap: t.spacing.md },
  list: { gap: t.spacing.sm },
  addButton: { alignSelf: 'flex-start' },
}));
