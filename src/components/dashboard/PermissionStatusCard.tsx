import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Button, Card, IconTile, ListRow, StatusBadge } from "@/components/ui";
import { useEndTimedPermission } from "@/hooks";
import { getQuickPosition } from "@/utils/geo";
import { getErrorMessage } from "@/utils/errors";
import { colors, spacing, typography } from "@/theme";
import type { TimedPermission } from "@/types";

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

const STATUS_LABEL: Record<TimedPermission["status"], string> = {
  pending: "Pending approval",
  rejected: "Declined",
  scheduled: "Scheduled",
  active: "Active",
  resolved: "Resolved",
};

/** A tap this long after the permission's end still counts from the end time (PERMISSION_END_GRACE_MS on the backend). */
const END_GRACE_MS = 15 * 60_000;

/**
 * "I'm back" for an approved permission whose pause is still open: before its end it ends it now, so the rest counts
 * as work; after its end (no location update has confirmed them back yet) it starts work again, counted from the end
 * time within 15 minutes of it, else from the tap. Shown while it is active (pause open), or approved ("scheduled")
 * and started before the first location update has opened the pause; gone once work has started again. The server
 * checks the position against the work area (lib/sessionTarget.ts on the backend) and refuses a permission that ran
 * through the shift end.
 */
function ImBack({ permission }: { permission: TimedPermission }) {
  const end = useEndTimedPermission();
  const [error, setError] = useState<string | null>(null);
  const now = Date.now();
  const endMs = new Date(permission.endTime).getTime();
  // Every permission pauses whatever the decision (server's pauseOpen); older servers: approved ones only.
  const open =
    permission.pauseOpen ??
    (permission.status === "active" || (permission.status === "scheduled" && new Date(permission.startTime).getTime() <= now));
  if (!open) return null;
  const ended = now >= endMs;

  const onPress = async () => {
    setError(null);
    let coords: { latitude: number; longitude: number; accuracy: number | null } | null = null;
    try {
      const pos = await getQuickPosition();
      coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy ?? null };
    } catch {
      // No fix: field workers don't need one; for everyone else the server explains that the location is needed.
    }
    end.mutate({ id: permission.id, coords }, { onError: (e) => setError(getErrorMessage(e, "Couldn't end the permission. Please try again.")) });
  };

  return (
    <View style={styles.back}>
      <Button label="I'm back" size="sm" icon="check" onPress={() => void onPress()} loading={end.isPending} />
      <Text style={styles.backHint}>
        {error ??
          (ended
            ? `Permission ended at ${formatTime(permission.endTime)}. Tap this once you're in your work area. Until ${formatTime(new Date(endMs + END_GRACE_MS).toISOString())} it counts from ${formatTime(permission.endTime)}; after that, from when you tap.`
            : `Back before ${formatTime(permission.endTime)}? Tap this once you're in your work area to start work time again now.`)}
      </Text>
    </View>
  );
}

interface PermissionStatusCardProps {
  permission: TimedPermission;
  /** Render as a ListRow (Home's "Today" card) instead of a standalone card. */
  asRow?: boolean;
  /** Hairline above the row (every row but the first in a card). */
  divider?: boolean;
}

/** Mirrors PresenceCard/LateNoticeCard's warning-tone convention — a self-
 * declared permission window is informational, not an error, but shares the
 * same "this affects your work time" visual weight as those. A declined
 * request gets the danger tone instead, since it's a rejection, not a
 * neutral/in-progress state. */
export function PermissionStatusCard({ permission, asRow, divider }: PermissionStatusCardProps) {
  const isActive = permission.status === "active";
  const isRejected = permission.status === "rejected";
  const tone = isRejected ? "danger" : "warning";
  const badge = (
    <StatusBadge label={STATUS_LABEL[permission.status]} tone={isActive ? "ink" : tone} />
  );
  const range = `${formatTime(permission.startTime)} – ${formatTime(permission.endTime)}${
    permission.endedEarlyAt ? ` · back at ${formatTime(permission.endedEarlyAt)}` : ""
  }`;

  if (asRow) {
    return (
      <View>
        <ListRow title="Timed permission" subtitle={range} trailing={badge} divider={divider} />
        <ImBack permission={permission} />
      </View>
    );
  }

  return (
    <Card tone={tone} style={styles.card}>
      <View style={styles.row}>
        <IconTile icon="clock" tone={tone} />
        <View style={styles.text}>
          <Text style={[styles.headline, isRejected && styles.headlineRejected]}>Timed permission</Text>
          <Text style={styles.subline}>{range}</Text>
        </View>
        {badge}
      </View>
      <ImBack permission={permission} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: spacing.sm + 4, padding: spacing.sm + 6 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm + 4 },
  text: { flex: 1, minWidth: 0 },
  headline: { ...typography.bodyStrong, fontSize: 14.5, color: colors.warning },
  headlineRejected: { color: colors.danger },
  subline: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  back: { gap: 6, paddingBottom: spacing.sm, paddingTop: 2 },
  backHint: { ...typography.caption, color: colors.textSecondary },
});
