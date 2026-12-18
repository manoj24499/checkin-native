import { useEffect, useRef } from "react";
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { G, Path } from "react-native-svg";
import { colors } from "@/theme";
import { LETTERS, O_RIGHT, TRACKS, WORDMARK_RATIO, WORDMARK_VIEWBOX } from "./logoPaths";

<<<<<<< HEAD
const WORDMARK = "TRAWOS";

const GRID = 104; // source design's coordinate grid — all offsets below are in this space
const DURATION_MS = 1100; // "roughly one second of build" per the source design's own copy
=======
const DURATION_MS = 1100;
>>>>>>> 95a7bb266159d9ad7939d7b925bcd844a32c36f2

interface LogoMarkProps {
  /**
   * Plays the one-shot build-in once on mount and holds its settled state.
   * false (default) renders the settled logo directly, no animation — use
   * for anything that isn't a genuine once-per-session moment.
   */
  animated?: boolean;
  /** Height of the logo; the width follows (about 4.1 times the height). */
  size?: number;
  /** Colour of the dark parts — pass colors.textOnDark on a dark panel,
   * defaults to colors.textPrimary for light backgrounds. */
  barColor?: string;
  /** Colour of the right track and the right half of the "o". */
  accentColor?: string;
  style?: StyleProp<ViewStyle>;
}

/**
<<<<<<< HEAD
 * The Trawos "Z-gate" mark: a top bar, a bottom bar, and a lime-green diagonal
 * stroke between them, wiped into view top-to-bottom. Imported from the
 * "Trawos Z-gate — Animated" Claude Design project.
=======
 * The full "Trawos" logo: the T is two pairs of parallel tracks meeting in one stem, the "o" is a circle split in two
 * (replaced the "Slant T" on 17 Dec 2026). The T is the first letter, so never put the typed name beside it.
 * Same shapes as the web's components/Logo.tsx.
>>>>>>> 95a7bb266159d9ad7939d7b925bcd844a32c36f2
 *
 * Animation technique deliberately avoids animating SVG geometry (react-native-svg's clip-path animation is a
 * known-flaky combination on Fabric): each track is a static SVG inside a plain View whose height grows
 * (`overflow: 'hidden'`, non-native driver, as in SlideToConfirmTrack.tsx), and the letters fade in with
 * opacity/transform on the native driver.
 */
export function LogoMark({
  animated = false,
  size = 32,
  barColor = colors.textPrimary,
  accentColor = colors.primary,
  style,
}: LogoMarkProps) {
  const width = size * WORDMARK_RATIO;
  const progress = useRef(new Animated.Value(animated ? 0 : 1)).current;
  const wipeProgress = useRef(new Animated.Value(animated ? 0 : 1)).current;

  useEffect(() => {
    if (!animated) return;
    Animated.parallel([
      Animated.timing(progress, { toValue: 1, duration: DURATION_MS, useNativeDriver: true }),
      Animated.timing(wipeProgress, { toValue: 1, duration: DURATION_MS, useNativeDriver: false }),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animated]);

  const leftHeight = wipeProgress.interpolate({ inputRange: [0, 0.35], outputRange: [0, size], extrapolate: "clamp" });
  const rightHeight = wipeProgress.interpolate({ inputRange: [0.2, 0.55], outputRange: [0, size], extrapolate: "clamp" });
  const lettersOpacity = progress.interpolate({ inputRange: [0.5, 0.8], outputRange: [0, 1], extrapolate: "clamp" });
  const lettersTranslateY = progress.interpolate({
    inputRange: [0.5, 0.8],
    outputRange: [size * 0.1, 0],
    extrapolate: "clamp",
  });

  return (
    <View style={[{ width, height: size }, style]} accessible accessibilityRole="image" accessibilityLabel="Trawos">
      <Animated.View style={[styles.layer, { width, height: leftHeight }]}>
        <Svg width={width} height={size} viewBox={WORDMARK_VIEWBOX} fill="none">
          <Path d={TRACKS.left} fill={barColor} />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.layer, { width, height: rightHeight }]}>
        <Svg width={width} height={size} viewBox={WORDMARK_VIEWBOX} fill="none">
          <Path d={TRACKS.right} fill={accentColor} />
        </Svg>
      </Animated.View>
      <Animated.View
        style={[styles.layer, { width, height: size, opacity: lettersOpacity, transform: [{ translateY: lettersTranslateY }] }]}
      >
        <Svg width={width} height={size} viewBox={WORDMARK_VIEWBOX} fill="none">
          {LETTERS.map((letter) => (
            <G key={letter.x} x={letter.x}>
              <Path d={letter.d} fill={barColor} />
            </G>
          ))}
          <G x={O_RIGHT.x}>
            <Path d={O_RIGHT.d} fill={accentColor} />
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: "absolute", top: 0, left: 0, overflow: "hidden" },
});
