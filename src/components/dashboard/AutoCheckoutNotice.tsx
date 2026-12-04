import { Pressable, StyleSheet, Text, View } from "react-native";
import { Card, IconTile } from "@/components/ui";
import { colors, spacing, typography } from "@/theme";

/** Shown after the server checked the employee out for leaving the office area, until they dismiss it or check in again. */
export function AutoCheckoutNotice({ onDismiss }: { onDismiss: () => void }) {
  return (
    <Card tone="danger" size="sm" style={styles.card}>
      <IconTile glyph="!" tone="danger" />
      <View style={styles.textWrap}>
        <Text style={styles.headline}>Checked out automatically</Text>
        <Text style={styles.subline}>
          You were away from the office area for 20 minutes without a permission, so you were checked out. Check in again when you are back at the office.
        </Text>
        <Pressable onPress={onDismiss} accessibilityRole="button" hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} style={styles.dismiss}>
          <Text style={styles.dismissText}>Dismiss</Text>
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm + 4, padding: 14 },
  textWrap: { flex: 1 },
  headline: { ...typography.bodyStrong, fontSize: 14, color: colors.danger },
  subline: { ...typography.caption, fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  dismiss: { alignSelf: "flex-start", paddingTop: 8 },
  dismissText: { ...typography.caption, fontSize: 13, color: colors.danger },
});
