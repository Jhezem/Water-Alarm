import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/theme';

interface StepperProps {
  totalSteps: number;
  currentStep: number;
}

export function Stepper({ totalSteps, currentStep }: StepperProps) {
  const theme = useAppTheme();

  return (
    <View style={styles.wrapper}>
      {Array.from({ length: totalSteps }, (_, index) => {
        const stepNumber = index + 1;
        const isActive = stepNumber === currentStep;
        const isDone = stepNumber < currentStep;

        return (
          <View key={stepNumber} style={styles.item}>
            <View
              style={[
                styles.dot,
                {
                  backgroundColor: isDone || isActive ? theme.colors.accent : theme.colors.surfaceAlt,
                  borderColor: isActive ? theme.colors.accent : theme.colors.border,
                },
              ]}>
              <Text style={[styles.dotLabel, { color: isDone || isActive ? '#ffffff' : theme.colors.textMuted }]}>
                {stepNumber}
              </Text>
            </View>
            {stepNumber < totalSteps ? (
              <View
                style={[
                  styles.line,
                  { backgroundColor: isDone ? theme.colors.accent : theme.colors.border },
                ]}
              />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dot: {
    width: 30,
    height: 30,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  line: {
    flex: 1,
    height: 2,
    marginHorizontal: 8,
  },
});
