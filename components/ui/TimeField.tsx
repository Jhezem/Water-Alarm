import { ReactNode, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';

import { useAppTheme } from '@/theme';
import { setTimeOnDate } from '@/utils/date';

interface TimeFieldProps {
  label: string;
  value: string;
  helperText?: string;
  errorText?: string;
  onChange: (value: string) => void;
  variant?: 'default' | 'onboarding-step2';
  icon?: ReactNode;
}

function toHHmm(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function TimeField({
  label,
  value,
  helperText,
  errorText,
  onChange,
  variant = 'default',
  icon,
}: TimeFieldProps) {
  const theme = useAppTheme();
  const [showPicker, setShowPicker] = useState(false);

  const dateValue = useMemo(() => setTimeOnDate(new Date(), value), [value]);

  const handleChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS !== 'ios') {
      setShowPicker(false);
    }

    if (!selectedDate || event.type === 'dismissed') {
      return;
    }

    onChange(toHHmm(selectedDate));
  };

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        {icon}
        <Text
          style={[
            styles.label,
            {
              color: variant === 'onboarding-step2' ? '#e2e8f0' : theme.colors.text,
              marginBottom: 0,
            },
          ]}>
          {label}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => setShowPicker(true)}
        style={({ pressed }) => [
          variant === 'onboarding-step2' ? styles.fieldStep2 : styles.field,
          {
            backgroundColor: variant === 'onboarding-step2' ? 'rgba(15,23,42,0.45)' : theme.colors.surface,
            borderColor: errorText
              ? theme.colors.danger
              : variant === 'onboarding-step2'
                ? 'rgba(148,163,184,0.12)'
                : theme.colors.border,
            opacity: pressed ? 0.85 : 1,
          },
        ]}>
        <Text
          style={[
            variant === 'onboarding-step2' ? styles.valueStep2 : styles.value,
            { color: variant === 'onboarding-step2' ? '#f8fafc' : theme.colors.text },
          ]}>
          {value}
        </Text>
      </Pressable>
      {errorText ? (
        <Text style={[styles.helper, { color: theme.colors.danger, marginTop: variant === 'onboarding-step2' ? 8 : 6 }]}>
          {errorText}
        </Text>
      ) : helperText ? (
        <Text
          style={[
            styles.helper,
            {
              color: variant === 'onboarding-step2' ? '#64748b' : theme.colors.textMuted,
              marginTop: variant === 'onboarding-step2' ? 8 : 6,
            },
          ]}>
          {helperText}
        </Text>
      ) : null}

      {showPicker ? (
        <DateTimePicker
          value={dateValue}
          mode="time"
          is24Hour
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleChange}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  field: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: 14,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  fieldStep2: {
    minHeight: 110,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    fontSize: 16,
    fontWeight: '600',
  },
  valueStep2: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  helper: {
    marginTop: 6,
    fontSize: 13,
  },
});
