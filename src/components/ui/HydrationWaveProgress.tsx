import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Stop,
} from "react-native-svg";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface HydrationWaveProgressColors {
  waterTop: string;
  waterBottom: string;
  ring: string;
  background: string;
}

interface HydrationWaveProgressProps {
  progress: number; // 0..1
  size?: number;
  strokeWidth?: number;
  showText?: boolean;
  colors?: HydrationWaveProgressColors;
}

const defaultColors: HydrationWaveProgressColors = {
  waterTop: "#33D6E6",
  waterBottom: "#3B82F6",
  ring: "#2E5FB3",
  background: "#0E1E3E",
};

function clampProgress(value: number): number {
  "worklet";
  return Math.max(0, Math.min(1, value));
}

function buildWavePath(
  width: number,
  height: number,
  baseline: number,
  amplitude: number,
  wavelength: number,
): string {
  let path = `M 0 ${baseline}`;

  for (let x = 0; x <= width; x += wavelength) {
    const cp1x = x + wavelength / 4;
    const cp1y = baseline - amplitude;
    const midx = x + wavelength / 2;
    const midy = baseline;

    const cp2x = x + (wavelength * 3) / 4;
    const cp2y = baseline + amplitude;
    const endx = x + wavelength;
    const endy = baseline;

    path += ` Q ${cp1x} ${cp1y} ${midx} ${midy}`;
    path += ` Q ${cp2x} ${cp2y} ${endx} ${endy}`;
  }

  path += ` L ${width} ${height} L 0 ${height} Z`;
  return path;
}

export function HydrationWaveProgress({
  progress,
  size = 160,
  strokeWidth = 8,
  showText = true,
  colors = defaultColors,
}: HydrationWaveProgressProps) {
  const clampedProgress = Math.max(0, Math.min(1, progress));
  const { t } = useTranslation();

  const center = size / 2;
  const ringRadius = center - strokeWidth / 2;
  const circumference = 2 * Math.PI * ringRadius;

  const inset = strokeWidth + 4;
  const waterDiameter = size - inset * 2;
  const waterX = inset;
  const waterY = inset;

  const waveWidth = waterDiameter * 2;
  const waveHeight = waterDiameter + 30;
  const waveAmplitudeFront = 8;
  const waveAmplitudeBack = 5;
  const wavelength = 58;

  const waveFrontPath = useMemo(
    () =>
      buildWavePath(waveWidth, waveHeight, 16, waveAmplitudeFront, wavelength),
    [waveWidth, waveHeight],
  );

  const waveBackPath = useMemo(
    () =>
      buildWavePath(waveWidth, waveHeight, 18, waveAmplitudeBack, wavelength),
    [waveWidth, waveHeight],
  );

  const progressSV = useSharedValue(clampedProgress);
  const phaseFront = useSharedValue(0);
  const phaseBack = useSharedValue(0);

  useEffect(() => {
    progressSV.value = withTiming(clampedProgress, {
      duration: 600,
      easing: Easing.out(Easing.cubic),
    });
  }, [clampedProgress, progressSV]);

  useEffect(() => {
    phaseFront.value = withRepeat(
      withTiming(1, { duration: 2200, easing: Easing.linear }),
      -1,
      false,
    );

    phaseBack.value = withRepeat(
      withTiming(1, { duration: 3400, easing: Easing.linear }),
      -1,
      false,
    );
  }, [phaseBack, phaseFront]);

  const ringAnimatedProps = useAnimatedProps(() => {
    const p = clampProgress(progressSV.value);
    return {
      strokeDashoffset: circumference * (1 - p),
    };
  });

  const waveLevelY = useDerivedValue(() => {
    const p = clampProgress(progressSV.value);
    return waterDiameter * (1 - p) - waveAmplitudeFront;
  });

  const frontWaveStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: -phaseFront.value * (waveWidth / 2) },
      { translateY: waveLevelY.value },
    ],
  }));

  const backWaveStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: -waveWidth / 4 - phaseBack.value * (waveWidth / 2) },
      { translateY: waveLevelY.value + 2 },
    ],
  }));

  const percentLabel = `${Math.round(clampedProgress * 100)}%`;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <View
        style={[
          styles.waterMask,
          {
            left: waterX,
            top: waterY,
            width: waterDiameter,
            height: waterDiameter,
            borderRadius: waterDiameter / 2,
            backgroundColor: colors.background,
          },
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.waveLayer,
            {
              width: waveWidth,
              height: waveHeight,
            },
            backWaveStyle,
          ]}
        >
          <Svg width={waveWidth} height={waveHeight}>
            <Defs>
              <LinearGradient
                id="waveBackGradient"
                x1="0%"
                y1="0%"
                x2="0%"
                y2="100%"
              >
                <Stop
                  offset="0%"
                  stopColor={colors.waterTop}
                  stopOpacity={0.65}
                />
                <Stop
                  offset="100%"
                  stopColor={colors.waterBottom}
                  stopOpacity={0.7}
                />
              </LinearGradient>
            </Defs>
            <Path d={waveBackPath} fill="url(#waveBackGradient)" />
          </Svg>
        </Animated.View>

        <Animated.View
          pointerEvents="none"
          style={[
            styles.waveLayer,
            {
              width: waveWidth,
              height: waveHeight,
            },
            frontWaveStyle,
          ]}
        >
          <Svg width={waveWidth} height={waveHeight}>
            <Defs>
              <LinearGradient
                id="waveFrontGradient"
                x1="0%"
                y1="0%"
                x2="0%"
                y2="100%"
              >
                <Stop
                  offset="0%"
                  stopColor={colors.waterTop}
                  stopOpacity={0.95}
                />
                <Stop
                  offset="100%"
                  stopColor={colors.waterBottom}
                  stopOpacity={0.95}
                />
              </LinearGradient>
            </Defs>
            <Path d={waveFrontPath} fill="url(#waveFrontGradient)" />
          </Svg>
        </Animated.View>
      </View>

      <Svg style={StyleSheet.absoluteFillObject} width={size} height={size}>
        <Circle
          cx={center}
          cy={center}
          r={ringRadius}
          stroke="rgba(62,116,208,0.35)"
          strokeWidth={strokeWidth}
          fill="none"
        />

        <AnimatedCircle
          cx={center}
          cy={center}
          r={ringRadius}
          stroke={colors.ring}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          animatedProps={ringAnimatedProps}
          rotation="-90"
          origin={`${center}, ${center}`}
        />
      </Svg>

      {showText ? (
        <View style={styles.textCenter} pointerEvents="none">
          <Text style={styles.percentText}>{percentLabel}</Text>
          <Text style={styles.captionText}>{t("home.dailyGoal")}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  waterMask: {
    position: "absolute",
    overflow: "hidden",
  },
  waveLayer: {
    position: "absolute",
    left: 0,
    top: 0,
  },
  textCenter: {
    alignItems: "center",
    justifyContent: "center",
  },
  percentText: {
    color: "#EAF2FF",
    fontSize: 42,
    fontWeight: "800",
    letterSpacing: -0.7,
    lineHeight: 46,
  },
  captionText: {
    marginTop: 2,
    color: "#55E2D2",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.9,
    textTransform: "uppercase",
  },
});
