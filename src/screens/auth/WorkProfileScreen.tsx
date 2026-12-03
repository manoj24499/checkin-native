import { useRef, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { Screen, Button, IconTile, Kicker, Rise, ScreenTitle, TextField } from "@/components/ui";
import { useAuth, useSaveWorkProfile } from "@/hooks";
import { getErrorMessage } from "@/utils/errors";
import { colors, spacing, typography } from "@/theme";

const valid = (v: string) => v.trim().length >= 2 && v.trim().length <= 80;

/**
 * Mandatory, blocking screen shown by RootNavigator while an employee has not given their department and role (the
 * server says so with `needsWorkProfile`). Same flow as the date of birth screen: on success it calls refreshProfile(),
 * and RootNavigator swaps this screen out on its own.
 */
export function WorkProfileScreen() {
  const { refreshProfile, logout } = useAuth();
  const save = useSaveWorkProfile();
  const [department, setDepartment] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const roleRef = useRef<TextInput>(null);

  const ready = valid(department) && valid(jobTitle);

  const submit = async () => {
    if (!ready) {
      setError("Enter your department and role (2 to 80 characters each).");
      return;
    }
    setError(null);
    try {
      await save.mutateAsync({ department: department.trim(), jobTitle: jobTitle.trim() });
      await refreshProfile();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <Screen scroll glow="subtle" tabBarClearance={false} contentStyle={styles.content}>
      <Rise delay={0} style={styles.header}>
        <IconTile icon="profile" tone="success" size={88} radius={44} />
        <Kicker>ONE QUICK THING</Kicker>
        <ScreenTitle style={styles.title}>Where do you work?</ScreenTitle>
        <Text style={styles.blurb}>Please add your department and role to continue. They show under your name on your profile.</Text>
      </Rise>

      <Rise delay={80}>
        <TextField
          label="DEPARTMENT"
          placeholder="e.g. Engineering"
          value={department}
          onChangeText={setDepartment}
          maxLength={80}
          autoCapitalize="words"
          returnKeyType="next"
          onSubmitEditing={() => roleRef.current?.focus()}
        />
        <TextField
          ref={roleRef}
          label="ROLE"
          placeholder="e.g. Developer"
          value={jobTitle}
          onChangeText={setJobTitle}
          maxLength={80}
          autoCapitalize="words"
          returnKeyType="done"
          onSubmitEditing={() => void submit()}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View>
          <Button label={save.isPending ? "Saving…" : "Save and continue"} onPress={() => void submit()} disabled={!ready || save.isPending} />
        </View>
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
  error: { ...typography.body, color: colors.danger, marginBottom: spacing.md },
  link: { ...typography.body, color: colors.textSecondary, textAlign: "center", marginTop: spacing.lg, textDecorationLine: "underline" },
});
