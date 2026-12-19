import { AppState } from "react-native";
import { create } from "zustand";

/**
 * Google Play's "prominent disclosure" for background location: before the app asks Android for location
 * permission that includes background use, it must show its own screen saying what is collected, why, and that
 * it continues when the app is closed, and the employee must actively agree. LocationDisclosureSheet (mounted
 * once in RootNavigator) renders it; services ask for it through confirmLocationDisclosure().
 */
interface LocationDisclosureState {
  open: boolean;
  /** True while the sheet is mounted; without it nobody could answer, so the gate says no. */
  mounted: boolean;
  pending: Promise<boolean> | null;
  resolve: ((agreed: boolean) => void) | null;
  setMounted: (mounted: boolean) => void;
  answer: (agreed: boolean) => void;
}

export const useLocationDisclosureStore = create<LocationDisclosureState>((set, get) => ({
  open: false,
  mounted: false,
  pending: null,
  resolve: null,
  setMounted: (mounted) => {
    set({ mounted });
    if (!mounted) get().answer(false);
  },
  answer: (agreed) => {
    const { resolve } = get();
    set({ open: false, pending: null, resolve: null });
    resolve?.(agreed);
  },
}));

/**
 * Shows the disclosure and resolves true only if the employee taps Continue. Call it right before asking
 * Android for location permission; skip the permission request when it resolves false. Concurrent callers
 * share one sheet. Resolves false straight away when the app isn't on screen (no one can read it, and Android
 * can't show its own prompt then either).
 */
export function confirmLocationDisclosure(): Promise<boolean> {
  const state = useLocationDisclosureStore.getState();
  if (state.pending) return state.pending;
  if (!state.mounted || AppState.currentState !== "active") return Promise.resolve(false);
  const pending = new Promise<boolean>((resolve) => {
    useLocationDisclosureStore.setState({ open: true, resolve });
  });
  useLocationDisclosureStore.setState({ pending });
  return pending;
}
