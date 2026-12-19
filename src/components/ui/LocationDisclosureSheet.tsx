import { useEffect } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { BottomSheet } from "./BottomSheet";
import { Button } from "./Button";
import { useLocationDisclosureStore } from "@/store/locationDisclosureStore";
import { colors, spacing, typography } from "@/theme";

const PRIVACY_POLICY_URL = "https://trawos.com/privacy";

/**
 * The background-location disclosure Google Play requires before the permission prompt (see
 * store/locationDisclosureStore.ts). Closing it any way other than Continue counts as "not now".
 */
export function LocationDisclosureSheet() {
  const open = useLocationDisclosureStore((s) => s.open);
  const answer = useLocationDisclosureStore((s) => s.answer);
  const setMounted = useLocationDisclosureStore((s) => s.setMounted);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, [setMounted]);

  return (
    <BottomSheet visible={open} onClose={() => answer(false)} kicker="Location use" title="Trawos uses your location">
      <Text style={styles.lead}>
        Trawos collects location data to confirm you are at your work location when you check in, and to record your
        location and travel route from check-in until check-out, even when the app is closed or not in use.
      </Text>

      <View style={styles.points}>
        <Text style={styles.point}>• Tracking stops as soon as you check out.</Text>
        <Text style={styles.point}>• Your employer&apos;s admins can see these locations and your working hours.</Text>
        <Text style={styles.point}>• We never sell your location or use it for ads.</Text>
      </View>

      <Text style={styles.next}>
        Next, your phone will ask for location access. Choose &quot;Allow all the time&quot; so your hours keep counting
        while the screen is off.
      </Text>

      <Pressable onPress={() => void Linking.openURL(PRIVACY_POLICY_URL).catch(() => {})} hitSlop={8}>
        <Text style={styles.link}>Read our privacy policy</Text>
      </Pressable>

      <View style={styles.footer}>
        <Button label="Continue" onPress={() => answer(true)} />
        <Pressable onPress={() => answer(false)} style={styles.notNow}>
          <Text style={styles.notNowLabel}>Not now</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  lead: { ...typography.body, lineHeight: 22, color: colors.ink, marginTop: spacing.sm },
  points: { marginTop: spacing.md, gap: 6 },
  point: { ...typography.body, lineHeight: 21, color: colors.textSecondary },
  next: { ...typography.caption, lineHeight: 18, color: colors.textSecondary, marginTop: spacing.md },
  link: { ...typography.bodyStrong, color: colors.accentText, marginTop: spacing.md },
  footer: { marginTop: spacing.lg },
  notNow: { alignSelf: "center", minHeight: 44, justifyContent: "center" },
  notNowLabel: { fontSize: 13, fontWeight: "600", fontFamily: "Inter_600SemiBold", color: colors.textSecondary },
});
