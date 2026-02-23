import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { theme } from '@/src/theme';

interface ProgressRingProps {
  size?: number;
  strokeWidth?: number;
  progress: number;
  centerTop: string;
  centerBottom: string;
}

function buildWavePath(
  width: number,
  totalHeight: number,
  baseline: number,
  amplitude: number,
  wavelength: number,
): string {
  let d = `M 0 ${baseline}`;
  for (let x = 0; x <= width; x += wavelength) {
    const cp1x = x + wavelength / 4;
    const cp1y = baseline - amplitude;
    const midx = x + wavelength / 2;
    const midy = baseline;
    const cp2x = x + (wavelength * 3) / 4;
    const cp2y = baseline + amplitude;
    const endx = x + wavelength;
    const endy = baseline;

    d += ` Q ${cp1x} ${cp1y} ${midx} ${midy}`;
    d += ` Q ${cp2x} ${cp2y} ${endx} ${endy}`;
  }

  d += ` L ${width} ${totalHeight} L 0 ${totalHeight} Z`;
  return d;
}

export function ProgressRing({
  size = 198,
  strokeWidth = 8,
  progress,
  centerTop,
  centerBottom,
}: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const normalizedProgress = Math.max(0, Math.min(1, progress));
  const dashOffset = circumference * (1 - normalizedProgress);

  const innerSize = Math.max(84, size - strokeWidth * 2 - 8);
  const waveSvgWidth = innerSize * 2;
  const waveSvgHeight = innerSize + 28;
  const baseline = 16;
  const wavelength = 54;

  const frontWavePhase = useRef(new Animated.Value(0)).current;
  const backWavePhase = useRef(new Animated.Value(0)).current;
  const levelProgress = useRef(new Animated.Value(normalizedProgress)).current;

  useEffect(() => {
    const frontLoop = Animated.loop(
      Animated.timing(frontWavePhase, {
        toValue: 1,
        duration: 2200,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    const backLoop = Animated.loop(
      Animated.timing(backWavePhase, {
        toValue: 1,
        duration: 3400,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );

    frontLoop.start();
    backLoop.start();
    return () => {
      frontLoop.stop();
      backLoop.stop();
    };
  }, [backWavePhase, frontWavePhase]);

  useEffect(() => {
    Animated.timing(levelProgress, {
      toValue: normalizedProgress,
      duration: 600,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [levelProgress, normalizedProgress]);

  const waveFrontX = frontWavePhase.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -waveSvgWidth / 2],
  });
  const waveBackX = backWavePhase.interpolate({
    inputRange: [0, 1],
    outputRange: [-waveSvgWidth / 4, -waveSvgWidth * 0.75],
  });
  const waterLevelY = levelProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [innerSize + 8, 12],
  });

  const frontPath = useMemo(
    () => buildWavePath(waveSvgWidth, waveSvgHeight, baseline, 9, wavelength),
    [waveSvgHeight, waveSvgWidth],
  );
  const backPath = useMemo(
    () => buildWavePath(waveSvgWidth, waveSvgHeight, baseline + 2, 6, wavelength),
    [waveSvgHeight, waveSvgWidth],
  );

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <View
        style={[
          styles.waveMask,
          {
            width: innerSize,
            height: innerSize,
            borderRadius: innerSize / 2,
          },
        ]}>
        <Animated.View
          style={[
            styles.waveLayer,
            {
              width: waveSvgWidth,
              height: waveSvgHeight,
              transform: [{ translateX: waveBackX }, { translateY: waterLevelY }],
            },
          ]}>
          <Svg width={waveSvgWidth} height={waveSvgHeight}>
            <Defs>
              <LinearGradient id="backWaveGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="#5DEADB" stopOpacity={0.7} />
                <Stop offset="100%" stopColor="#2F7EF2" stopOpacity={0.7} />
              </LinearGradient>
            </Defs>
            <Path d={backPath} fill="url(#backWaveGradient)" />
          </Svg>
        </Animated.View>

        <Animated.View
          style={[
            styles.waveLayer,
            {
              width: waveSvgWidth,
              height: waveSvgHeight,
              transform: [{ translateX: waveFrontX }, { translateY: waterLevelY }],
            },
          ]}>
          <Svg width={waveSvgWidth} height={waveSvgHeight}>
            <Defs>
              <LinearGradient id="frontWaveGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="#3CF1DF" stopOpacity={0.95} />
                <Stop offset="100%" stopColor="#3B82F6" stopOpacity={0.95} />
              </LinearGradient>
            </Defs>
            <Path d={frontPath} fill="url(#frontWaveGradient)" />
          </Svg>
        </Animated.View>
      </View>

      <Svg style={StyleSheet.absoluteFillObject} width={size} height={size}>
        <Defs>
          <LinearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#2C5FB8" />
            <Stop offset="100%" stopColor="#3B82F6" />
          </LinearGradient>
        </Defs>

        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(76,129,226,0.35)"
          strokeWidth={strokeWidth}
          fill="transparent"
        />

        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="url(#ringGradient)"
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>

      <View style={styles.center}>
        <Text style={styles.top}>{centerTop}</Text>
        <Text style={styles.bottom}>{centerBottom}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  waveMask: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(26,70,160,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(71,124,230,0.42)',
  },
  waveLayer: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  top: {
    color: theme.colors.textPrimary,
    fontSize: 44,
    fontWeight: '800',
    lineHeight: 48,
  },
  bottom: {
    marginTop: 2,
    color: '#76F2E5',
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
});
