import type { useTranslation } from 'react-i18next';
import { CUSTOM_MOOD_PREFIX } from '@/db/checkIns';

type TFunction = ReturnType<typeof useTranslation>['t'];

/**
 * Display name of an emotion. Built-in emotions are translated; emotions the user added
 * ("custom:bored") show the user's own words.
 */
export function moodLabel(t: TFunction, key: string, savedLabel?: string): string {
  if (key.startsWith(CUSTOM_MOOD_PREFIX)) {
    if (savedLabel) return savedLabel;
    const text = key.slice(CUSTOM_MOOD_PREFIX.length);
    return text.charAt(0).toLocaleUpperCase() + text.slice(1);
  }
  return t(`checkin.mood.options.${key}`, { defaultValue: savedLabel ?? key });
}
