import { useRef, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { Screen, Button, IconTile, Kicker, Rise, ScreenTitle, TextField } from "@/components/ui";
import { useAuth, useSaveDateOfBirth } from "@/hooks";
import { getErrorMessage } from "@/utils/errors";
import { colors, spacing, typography } from "@/theme";

/** "YYYY-MM-DD" for a real calendar date, or null (e.g. 31 Feb, or letters). */
function toDateKey(day: string, month: string, year: string): string | null {
  const d = Number(day);
  const m = Number(month);
  const y = Number(year);
  if (!Number.isInteger(d) || !Number.isInteger(m) || !Number.isInteger(y)) return null;
  if (year.length !== 4 || y < 1940) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  if (date.getTime() > Date.now()) return null;
  return `${year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/**
 * Mandatory, blocking screen shown by RootNavigator while an employee has not given their date of birth (the server
 * says so with `needsDateOfBirth`). Teammates only ever see the day and month, in the birthdays list on My Page. On
 * success it calls refreshProfile(), and RootNavigator swaps this screen out on its own, like the face enrolment gate.
 */
export function DateOfBirthScreen() {
  const { refreshProfile, logout } = useAuth();
  const save = useSaveDateOfBirth();
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [error, setError] = useState<string | null>(null);
  const monthRef = useRef<TextInput>(null);
  const yearRef = useRef<TextInput>(null);

  const key = toDateKey(day, month, year);

  const submit = async () => {
    if (!key) {
      setError("Enter a real date, for example 14 / 03 / 1994.");
      return;
    }
    setError(null);
    try {
      await save.mutateAsync(key);
      await refreshProfile();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <Screen scroll glow="subtle" tabBarClearance={false} contentStyle={styles.content}>
      <Rise delay={0} style={styles.header}>
        <IconTile icon="calendar" tone="success" size={88} radius={44} />
        <Kicker>ONE QUICK THING</Kicker>
        <ScreenTitle style={styles.title}>When&apos;s your birthday?</ScreenTitle>
        <Text style={styles.blurb}>
          Please add your date of birth to continue. Teammates will see only the day and month in the upcoming
          birthdays list, never the year.
        </Text>
      </Rise>

      <Rise delay={80}>
        <View style={styles.row}>
          <View style={styles.cell}>
            <TextField
              label="DAY"
              placeholder="DD"
              keyboardType="number-pad"
              maxLength={2}
              value={day}
              onChangeText={(v) => {
                const t = v.replace(/\D/g, "");
                setDay(t);
                if (t.length === 2) monthRef.current?.focus();
              }}
              returnKeyType="next"
            />
          </View>
          <View style={styles.cell}>
            <TextField
              ref={monthRef}
              label="MONTH"
              placeholder="MM"
              keyboardType="number-pad"
              maxLength={2}
              value={month}
              onChangeText={(v) => {
                const t = v.replace(/\D/g, "");
                setMonth(t);
                if (t.length === 2) yearRef.current?.focus();
              }}
              returnKeyType="next"
            />
          </View>
          <View style={[styles.cell, styles.yearCell]}>
            <TextField
              ref={yearRef}
              label="YEAR"
              placeholder="YYYY"
              keyboardType="number-pad"
              maxLength={4}
              value={year}
              onChangeText={(v) => setYear(v.replace(/\D/g, ""))}
              returnKeyType="done"
              onSubmitEditing={() => void submit()}
            />
          </View>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Button label={save.isPending ? "Saving…" : "Save and continue"} onPress={() => void submit()} disabled={!key || save.isPending} />
        <Text style={styles.link} onPress={() => void logout()} accessibilityRole="button">
          Wrong account? Sign out
        </Text>
      </Rise>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingVertical: spacing.xl, justifyContent: "center", flexGrow: 1 },
  header: { alignItems: "center", marginBottom: spacing.lg },
  title: { marginTop: spacing.xs, textAlign: "center" },
  blurb: { ...typography.body, color: colors.textSecondary, textAlign: "center", marginTop: spacing.sm, maxWidth: 320 },
  row: { flexDirection: "row", gap: spacing.sm },
  cell: { flex: 1 },
  yearCell: { flex: 1.4 },
  error: { ...typography.body, color: colors.danger, marginBottom: spacing.md },
  link: { ...typography.body, color: colors.textSecondary, textAlign: "center", marginTop: spacing.lg, textDecorationLine: "underline" },
});
