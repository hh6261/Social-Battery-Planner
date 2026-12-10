import { type Href, router, useLocalSearchParams, useNavigation } from 'expo-router';
import { StackActions } from '@react-navigation/native';

/**
 * Moves out of the check-in flow. The check-in screens live in their own little stack
 * (src/app/checkin) inside the app's main stack, so "leaving" means acting on the PARENT stack.
 */
export function useCheckInNav() {
  const navigation = useNavigation();
  const root = () => navigation.getParent() ?? navigation;

  return {
    /** Close the whole check-in flow and return to wherever the user came from. */
    leave: () => root().goBack(),
    /** After saving a NEW check-in: low battery -> screen 15, otherwise -> the daily log. */
    finishNew: (isLow: boolean) => {
      if (isLow) {
        root().dispatch(StackActions.replace('low-battery'));
      } else {
        root().dispatch(StackActions.popToTop());
        router.navigate('/tracker');
      }
    },
  };
}

/**
 * Where "Next" and "Skip" lead from a check-in step.
 * Opened from the confirmation screen to change one answer (?from=confirm), the step goes straight
 * back to that screen instead of walking through every later step again (finding H-05 / UT-4).
 */
export function useStepNext(nextPath: Href) {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const fromConfirm = from === 'confirm';
  return {
    fromConfirm,
    goNext: () => (fromConfirm ? router.back() : router.push(nextPath)),
  };
}
