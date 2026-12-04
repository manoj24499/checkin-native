import { StyleSheet, Text, View } from "react-native";
import { Card, ListRow, SectionHeader } from "@/components/ui";
import { useBirthdays } from "@/hooks";
import { colors, fontFamilies } from "@/theme";
import type { Birthday } from "@/types";

const when = (n: number) => (n === 0 ? "Today" : n === 1 ? "Tomorrow" : `In ${n} days`);

/** The next few birthdays in the organization, under the day's cards. Shows nothing until there is one to show. */
export function BirthdaysCard() {
  const { data } = useBirthdays();
  const items = (data ?? []).slice(0, 2);
  if (items.length === 0) return null;

  return (
    <Card style={styles.card}>
      <SectionHeader title="Upcoming birthdays" style={styles.header} />
      {items.map((b: Birthday, i) => (
        <ListRow
          key={b.id}
          divider={i > 0}
          leading={
            <View style={[styles.badge, b.inDays === 0 && styles.badgeToday]}>
              <Text style={styles.badgeText}>{b.inDays === 0 ? "🎂" : b.initials}</Text>
            </View>
          }
          title={b.isYou ? "You" : b.name}
          subtitle={b.dateLabel}
          value={when(b.inDays)}
          valueTone={b.inDays === 0 ? "success" : "muted"}
        />
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: 4, paddingVertical: 12 },
  header: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 4 },
  badge: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(23,19,15,0.06)" },
  badgeToday: { backgroundColor: "rgba(239,108,0,0.16)" },
  badgeText: { fontSize: 13, fontFamily: fontFamilies.semiBold, color: colors.ink },
});
