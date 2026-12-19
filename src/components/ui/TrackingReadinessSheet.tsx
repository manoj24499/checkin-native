import { useCallback, useEffect, useState } from "react";
import * as Device from "expo-device";
import { AppState, Pressable, StyleSheet, Text, View } from "react-native";
import { BottomSheet } from "./BottomSheet";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { useTrackingFixStore } from "@/store/trackingFixStore";
import {
  checkTrackingReadiness,
  clearTrackingStartFailed,
  trackingStartFailed,
  openBatterySettings,
  requestAlwaysLocation,
  type TrackingReadiness,
} from "@/services/trackingReadiness";
import { startLocationTracking } from "@/services/locationTracking";
import { useAttendanceSessionStore } from "@/store/attendanceSessionStore";
import { colors, radius, spacing, typography } from "@/theme";

/** Steps for the phone brands that kill background apps even with battery saving off. */
function oemHint(): string {
  const brand = (Device.brand ?? "").toLowerCase();
  if (/xiaomi|redmi|poco/.test(brand)) return "Xiaomi/Redmi/POCO: Settings > Apps > Manage apps > Trawos > turn on Autostart, and set Battery saver to No restrictions.";
  if (/oppo|realme|oneplus/.test(brand)) return "Oppo/Realme/OnePlus: Settings > Apps > Trawos > Battery usage > Allow background activity, and turn on Auto-launch.";
  if (/vivo|iqoo/.test(brand)) return "Vivo/iQOO: Settings > Battery > Background power consumption > Trawos > Allow, and turn on Autostart.";
  if (/samsung/.test(brand)) return "Samsung: Settings > Battery > Background usage limits > Never sleeping apps > add Trawos.";
  if (/huawei|honor/.test(brand)) return "Huawei/Honor: Settings > Apps > App launch > Trawos > Manage manually, allow all three switches.";
  return "On Xiaomi, Oppo, Vivo, Realme and Samsung phones, also allow Autostart (or Run in background) for this app.";
}

function Row({
  n,
  ok,
  title,
  hint,
  action,
}: {
  n: number;
  ok: boolean;
  title: string;
  hint: string;
  action?: React.ReactNode;
}) {
  return (
    <View style={[styles.row, ok && styles.rowDone]}>
      <View style={[styles.badge, ok && styles.badgeDone]}>
        {ok ? (
          <Icon name="checkmark" size={18} color={colors.success} strokeWidth={3} />
        ) : (
          <Text style={styles.badgeText}>{n}</Text>
        )}
      </View>
      <View style={styles.rowBody}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowHint}>{hint}</Text>
        {!ok && action ? <View style={styles.rowAction}>{action}</View> : null}
      </View>
    </View>
  );
}

/**
 * "Keep location sharing on": explains the two phone settings that decide whether a field worker's
 * route is recorded all day, checks them live, and links straight to the right screens. Re-checks
 * whenever the app comes back to the foreground, so it updates as soon as they return from Settings.
 */
export function TrackingReadinessSheet() {
  const open = useTrackingFixStore((s) => s.open);
  const onContinue = useTrackingFixStore((s) => s.onContinue);
  const close = useTrackingFixStore((s) => s.close);
  const [state, setState] = useState<TrackingReadiness | null>(null);

  const recheck = useCallback(async () => {
    // Back from Settings after a failed start: try starting for real; only that proves the permission is now right.
    if (trackingStartFailed()) {
      const s = useAttendanceSessionStore.getState();
      if (s.activeAttendanceId && s.checkedInAt) {
        clearTrackingStartFailed();
        await startLocationTracking(s.activeAttendanceId, s.checkedInAt, { interactive: false });
      }
    }
    const next = await checkTrackingReadiness();
    setState(next);
    // Everything is fine now: make sure tracking is actually running again.
    if (next.ok) {
      const s = useAttendanceSessionStore.getState();
      if (s.activeAttendanceId && s.checkedInAt) void startLocationTracking(s.activeAttendanceId, s.checkedInAt, { interactive: false });
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void recheck();
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active") void recheck();
    });
    return () => sub.remove();
  }, [open, recheck]);

  const ok = state?.ok ?? false;
  const stepsLeft = (state && state.foreground && state.background ? 0 : 1) + (state && !state.batteryRestricted ? 0 : 1);
  const proceed = () => {
    const next = onContinue;
    close();
    next?.();
  };

  return (
    <BottomSheet visible={open} onClose={close} kicker="LOCATION SHARING" title="Keep location sharing on">
      <Text style={styles.intro}>
        Two phone settings keep your hours counting while the screen is off.
      </Text>

      <Row
        n={1}
        ok={!!state?.foreground && !!state?.background}
        title="Location: Allow all the time"
        hint="Without this, Android stops sharing location as soon as the screen turns off."
        action={<Button size="sm" label="Allow all the time" onPress={() => void requestAlwaysLocation().then(recheck)} />}
      />
      <Row
        n={2}
        ok={state ? !state.batteryRestricted : false}
        title="Battery: don't restrict this app"
        hint="Battery saver is the most common reason tracking stops partway through the day."
        action={<Button size="sm" label="Turn off battery saving" onPress={() => void openBatterySettings()} />}
      />

      <Text style={styles.oem}>
        {oemHint()} Keep the app in your recent apps instead of swiping it away.
      </Text>

      <View style={styles.footer}>
        {ok ? (
          <Button label={onContinue ? "Continue check-in" : "Done"} onPress={proceed} />
        ) : onContinue ? (
          <>
            <Button label={`${stepsLeft} ${stepsLeft === 1 ? "step" : "steps"} left`} onPress={() => {}} disabled />
            <Pressable onPress={proceed} style={styles.anyway}>
              <Text style={styles.anywayLabel}>Check in anyway</Text>
            </Pressable>
          </>
        ) : (
          <Button label="Close" variant="secondary" onPress={close} />
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  intro: { ...typography.body, lineHeight: 22, color: colors.textSecondary, marginTop: spacing.sm, marginBottom: spacing.md },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm + 4,
    marginBottom: spacing.sm,
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.background,
  },
  rowDone: { borderColor: "rgba(76,195,138,0.4)", backgroundColor: "rgba(76,195,138,0.06)" },
  badge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primaryMuted,
  },
  badgeDone: { backgroundColor: colors.successMuted },
  badgeText: { fontSize: 15, fontFamily: "Inter_700Bold", fontWeight: "700", color: colors.primaryDark },
  rowBody: { flex: 1 },
  rowTitle: { ...typography.bodyStrong, color: colors.ink },
  rowHint: { ...typography.caption, lineHeight: 18, color: colors.textSecondary, marginTop: 4 },
  rowAction: { marginTop: spacing.sm + 4, alignSelf: "stretch" },
  oem: {
    ...typography.caption,
    color: colors.textSecondary,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.input,
    padding: spacing.sm + 4,
    marginBottom: spacing.md,
  },
  footer: { marginTop: spacing.xs },
  anyway: { alignSelf: "center", minHeight: 44, justifyContent: "center" },
  anywayLabel: { fontSize: 13, fontWeight: "600", fontFamily: "Inter_600SemiBold", color: colors.textSecondary },
});
