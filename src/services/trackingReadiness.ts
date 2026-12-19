import { Linking, Platform } from "react-native";
import * as Location from "expo-location";
import * as Battery from "expo-battery";
import * as IntentLauncher from "expo-intent-launcher";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { confirmLocationDisclosure } from "@/store/locationDisclosureStore";

// Must match android.package in app.json, or the battery-settings shortcut opens for the wrong app.
const PACKAGE_NAME = "com.a2m8ai.trawos";

export interface TrackingReadiness {
  /** Location while the app is open. */
  foreground: boolean;
  /** "Allow all the time" — without it Android stops location once the app is in the background. */
  background: boolean;
  /** True when Android's battery saver is still allowed to restrict the app (the usual reason tracking dies). */
  batteryRestricted: boolean;
  ok: boolean;
}

/**
 * Set when Android refused to start background location even though the permission query said "granted"
 * (seen when the phone's setting is "Allow only while using the app": the query can still report granted).
 * A failed start is the one signal that can't be wrong, so while it is set "Allow all the time" counts as missing.
 */
let startFailed = false;
export function markTrackingStartFailed() {
  startFailed = true;
}
export function clearTrackingStartFailed() {
  startFailed = false;
}
export function trackingStartFailed() {
  return startFailed;
}

/**
 * What the phone must allow for a field worker's route to keep recording while the
 * phone is in a pocket. Used at check-in and from the "Fix now" prompt.
 */
export async function checkTrackingReadiness(): Promise<TrackingReadiness> {
  const [fg, bg] = await Promise.all([
    Location.getForegroundPermissionsAsync().catch(() => null),
    Location.getBackgroundPermissionsAsync().catch(() => null),
  ]);
  let batteryRestricted = false;
  if (Platform.OS === "android") {
    // `true` = battery optimization is still ON for this app. If the OS can't tell us, assume fine.
    batteryRestricted = await Battery.isBatteryOptimizationEnabledAsync().catch(() => false);
  }
  const foreground = fg?.status === "granted";
  const background = bg?.status === "granted" && !startFailed;
  return { foreground, background, batteryRestricted, ok: foreground && background && !batteryRestricted };
}

const BATTERY_PROMPT_KEY = "checkin.batteryPromptAt";
const BATTERY_PROMPT_EVERY_MS = 24 * 60 * 60 * 1000;

/**
 * True (at most once a day) when this Android phone still lets battery saver restrict the app, the usual reason
 * sharing dies partway through the day. The caller then opens the "Keep location sharing on" sheet, whose
 * battery row jumps straight to the system screen.
 */
export async function shouldPromptBatteryExemption(): Promise<boolean> {
  if (Platform.OS !== "android") return false;
  const restricted = await Battery.isBatteryOptimizationEnabledAsync().catch(() => false);
  if (!restricted) return false;
  const last = Number(await AsyncStorage.getItem(BATTERY_PROMPT_KEY).catch(() => null)) || 0;
  if (Date.now() - last < BATTERY_PROMPT_EVERY_MS) return false;
  await AsyncStorage.setItem(BATTERY_PROMPT_KEY, String(Date.now())).catch(() => {});
  return true;
}

/** Asks for "Allow all the time"; if the system won't show its prompt any more, opens the app's settings page. */
export async function requestAlwaysLocation(): Promise<void> {
  // Google Play's background-location disclosure comes first; "Not now" leaves everything as it is.
  if (!(await confirmLocationDisclosure())) return;
  // After a failed start the system's "granted" can't be trusted and it won't show a prompt anyway: go to Settings.
  if (!startFailed) {
    const fg = await Location.requestForegroundPermissionsAsync();
    if (fg.status === "granted") {
      const bg = await Location.requestBackgroundPermissionsAsync();
      if (bg.status === "granted") return;
    }
  }
  await Linking.openSettings();
}

/** Opens Android's "stop restricting this app's battery" screen for the app. */
export async function openBatterySettings(): Promise<void> {
  if (Platform.OS !== "android") {
    await Linking.openSettings();
    return;
  }
  try {
    await IntentLauncher.startActivityAsync("android.settings.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS", {
      data: `package:${PACKAGE_NAME}`,
    });
  } catch {
    try {
      await IntentLauncher.startActivityAsync("android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS");
    } catch {
      await Linking.openSettings();
    }
  }
}
