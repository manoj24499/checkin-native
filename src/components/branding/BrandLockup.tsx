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
    <View style={style} accessibilityRole="header">
      <LogoMark size={size} barColor={color} />
    </View>
  );
}
