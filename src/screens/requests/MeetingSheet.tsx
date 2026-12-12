import { useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Button, Chip, TextField, IssueDialog } from "@/components/ui";
import { TimeSlotPicker, formatSlotLabel } from "@/components/checkin";
import { useAuth, useAttendanceStatus, useAddMeeting } from "@/hooks";
import { getErrorMessage, isNetworkError } from "@/utils/errors";
import { colors, fontFamilies, spacing, typography } from "@/theme";

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** Midnight (local time) of today plus `offset` days. */
function dayStart(offset: number): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d;
}

/** "HH:mm" (hours may run past 24 for after-midnight times) on the given day, in local time. */
function slotToDate(hhmm: string, day: Date): Date {
  return new Date(day.getTime() + toMin(hhmm) * 60_000);
}

/** Meetings can be added for the last 7 days (remembered late) and up to 7 days ahead. */
const DAYS_BACK = 7;
const DAYS_AHEAD = 6;

/** Form body for the "Add a meeting" sheet. A meeting before or after the shift is added here (no check-in needed)
 * and waits for the admin's approval; once approved, its time is added to the worked hours of the day picked.
 * Work up to 6:00 AM belongs to the previous day, which is why the time slots run from 6 AM to 6 AM the next
 * morning: picking a day and 3:00 AM (next day) is that night, counted on the day picked. One that sits inside
 * the shift needs nothing, and is refused. */
export function MeetingSheet({ onDone }: { onDone: () => void }) {
  const { user } = useAuth();
  const statusQuery = useAttendanceStatus(user?.employeeCode);
  const shiftStart = statusQuery.data?.exists ? statusQuery.data.shiftStartTime : null;
  const shiftEnd = statusQuery.data?.exists ? statusQuery.data.shiftEndTime : null;

  const { mutateAsync, isPending } = useAddMeeting();
  const [dayOffset, setDayOffset] = useState(0);
  const [startSlot, setStartSlot] = useState<string | null>(null);
  const [endSlot, setEndSlot] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [submitError, setSubmitError] = useState<unknown>(null);

  const days = useMemo(
    () =>
      Array.from({ length: DAYS_BACK + 1 + DAYS_AHEAD }, (_, i) => {
        const offset = i - DAYS_BACK;
        const d = dayStart(offset);
        const label =
          offset === 0
            ? "Today"
            : offset === 1
              ? "Tomorrow"
              : offset === -1
                ? "Yesterday"
                : d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
        return { offset, label };
      }),
    [],
  );
  // The day chips start a week back; open the row scrolled to "Today".
  const dayRowRef = useRef<ScrollView>(null);
  const scrolledToToday = useRef(false);

  // The shift times the app knows are today's, so the "this is during your shift" hint only applies to today;
  // for other days the server makes the call.
  const insideShift = useMemo(() => {
    if (dayOffset !== 0 || !startSlot || !endSlot || !shiftStart || !shiftEnd) return false;
    const overnight = toMin(shiftEnd) <= toMin(shiftStart);
    const sStart = toMin(shiftStart);
    const sEnd = toMin(shiftEnd) + (overnight ? 1440 : 0);
    return toMin(startSlot) >= sStart && toMin(endSlot) <= sEnd;
  }, [dayOffset, startSlot, endSlot, shiftStart, shiftEnd]);

  const canSubmit = !!startSlot && !!endSlot && title.trim().length > 0 && !insideShift;

  const pickedDayLabel = dayStart(dayOffset).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  const crossesMidnight = (!!startSlot && toMin(startSlot) >= 1440) || (!!endSlot && toMin(endSlot) > 1440);

  const onSubmit = async () => {
    if (!startSlot || !endSlot || !title.trim()) return;
    setSubmitError(null);
    const day = dayStart(dayOffset);
    try {
      await mutateAsync({
        title: title.trim(),
        startAt: slotToDate(startSlot, day).toISOString(),
        endAt: slotToDate(endSlot, day).toISOString(),
      });
      onDone();
    } catch (error) {
      setSubmitError(error);
    }
  };

  return (
    <View>
      <Text style={styles.blurb}>
        Add a meeting that is before or after your shift. You don't need to be checked in. Pick the day the hours
        belong to: a meeting after midnight, up to 6 AM, counts on the day before. Once your admin approves it, its
        time is added to that day's worked hours.
      </Text>

      <View style={styles.block}>
        <Text style={styles.label}>DAY</Text>
        <ScrollView ref={dayRowRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {days.map((d) => (
            <View
              key={d.offset}
              onLayout={
                d.offset === 0
                  ? (e) => {
                      if (scrolledToToday.current) return;
                      scrolledToToday.current = true;
                      dayRowRef.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - spacing.md), animated: false });
                    }
                  : undefined
              }
            >
              <Chip label={d.label} selected={d.offset === dayOffset} onPress={() => setDayOffset(d.offset)} />
            </View>
          ))}
        </ScrollView>
      </View>

      <View style={styles.block}>
        <TimeSlotPicker label="STARTS" value={startSlot} onChange={setStartSlot} allowOvernight />
      </View>
      <View style={styles.block}>
        <TimeSlotPicker label="ENDS" value={endSlot} onChange={setEndSlot} disabledAtOrBefore={startSlot} allowOvernight />
        {shiftStart && shiftEnd && dayOffset === 0 ? (
          <Text style={styles.hint}>
            Your shift today is {formatSlotLabel(shiftStart)} to {formatSlotLabel(shiftEnd)}. Meetings inside it don't need adding.
          </Text>
        ) : null}
        {insideShift ? <Text style={styles.warn}>This is during your shift, so there's nothing to add.</Text> : null}
        {startSlot && endSlot && !insideShift ? (
          <Text style={styles.hint}>
            {crossesMidnight ? "Runs past midnight. " : ""}Once approved, its time counts on {pickedDayLabel}.
          </Text>
        ) : null}
      </View>

      <View style={styles.block}>
        <TextField label="MEETING" placeholder="e.g. Client call, team sync" value={title} onChangeText={setTitle} />
      </View>

      <Button
        label="Send for approval"
        onPress={onSubmit}
        loading={isPending}
        disabled={!canSubmit}
        pulse={canSubmit}
        style={styles.submit}
      />

      <IssueDialog
        visible={!!submitError}
        kicker={isNetworkError(submitError) ? "NO CONNECTION" : "MEETING NOT ADDED"}
        title={isNetworkError(submitError) ? "You're offline" : "Couldn't add the meeting"}
        body={getErrorMessage(submitError, "Couldn't add the meeting. Please try again.")}
        primaryLabel="Dismiss"
        onPrimary={() => setSubmitError(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  blurb: { ...typography.caption, lineHeight: 19, color: colors.textSecondary, marginTop: spacing.sm },
  block: { marginTop: spacing.md + 4 },
  label: { ...typography.statLabel, color: colors.textSecondary, marginBottom: spacing.sm },
  row: { gap: spacing.sm },
  hint: { fontSize: 12.5, lineHeight: 17, fontFamily: fontFamilies.regular, color: colors.textSecondary, marginTop: spacing.sm },
  warn: { fontSize: 12.5, lineHeight: 17, fontFamily: fontFamilies.medium, color: colors.danger, marginTop: spacing.sm },
  submit: { marginTop: spacing.lg },
});
