import { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';

import { setTimeOnDate } from '@/utils/date';

interface TimeInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function toHHmm(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function TimeInput({ label, value, onChange }: TimeInputProps) {
  const [showPicker, setShowPicker] = useState(false);

  const dateValue = useMemo(() => setTimeOnDate(new Date(), value), [value]);

  const handleChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS !== 'ios') {
      setShowPicker(false);
    }

    if (event.type === 'dismissed' || !selectedDate) {
      return;
    }

    onChange(toHHmm(selectedDate));
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <Pressable onPress={() => setShowPicker(true)} style={styles.field}>
        <Text style={styles.value}>{value}</Text>
      </Pressable>

      {showPicker ? (
        <DateTimePicker
          value={dateValue}
          mode="time"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          is24Hour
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
    color: '#1f2937',
    marginBottom: 6,
    fontWeight: '600',
  },
  field: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
  },
  value: {
    fontSize: 16,
    color: '#111827',
  },
});
