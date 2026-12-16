import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { GradientFill } from "@/components/ui";
import { colors, typography } from "@/theme";

interface BrandTileProps {
  /** Tile size. Default 36 (Login.dc.html header). */
  size?: number;
  style?: StyleProp<ViewStyle>;
}

/** The logo tile: orange gradient rounded square with the Trawos "Slant T" (white bar, dark stem), as on the app icon. */
export function BrandTile({ size = 36, style }: BrandTileProps) {
  const glyph = Math.round(size * 0.56);
  return (
    <GradientFill
      style={[{ width: size, height: size, borderRadius: Math.round(size / 3), alignItems: "center", justifyContent: "center" }, style]}
    >
      <Svg width={glyph} height={glyph} viewBox="16 16 72 72" fill="none">
        <Rect x={16} y={16} width={72} height={14} fill="#FFFFFF" />
        <Path d="M62 30 L50 88 H36 L48 30 Z" fill={colors.onOrange} />
      </Svg>
    </GradientFill>
  );
}

/** Tile + "TRAWOS" wordmark (Space Grotesk 15/700, +2 tracking). */
export function BrandLockup({ size = 36, color = colors.ink, style }: BrandTileProps & { color?: string }) {
  return (
    <View style={[styles.row, style]} accessibilityRole="header" accessibilityLabel="Trawos">
      <BrandTile size={size} />
      <Text style={[styles.word, { color }]}>TRAWOS</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  word: { ...typography.wordmark },
});
