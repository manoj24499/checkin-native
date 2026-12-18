import { View, type StyleProp, type ViewStyle } from "react-native";
import { colors } from "@/theme";
import { LogoMark } from "./LogoMark";

interface BrandLockupProps {
  /** Height of the logo. Default 32 (sign-in header). */
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

/** The "Trawos" logo as a screen header (sign-in and app-locked screens). */
export function BrandLockup({ size = 32, color = colors.ink, style }: BrandLockupProps) {
  return (
<<<<<<< HEAD
    <GradientFill
      style={[{ width: size, height: size, borderRadius: Math.round(size / 3), alignItems: "center", justifyContent: "center" }, style]}
    >
      <Svg width={glyph} height={glyph} viewBox="0 0 24 24" fill="none">
        <Path d="M5 12l4 4 10-10" stroke={colors.onOrange} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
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
=======
    <View style={style} accessibilityRole="header">
      <LogoMark size={size} barColor={color} />
>>>>>>> 95a7bb266159d9ad7939d7b925bcd844a32c36f2
    </View>
  );
}
