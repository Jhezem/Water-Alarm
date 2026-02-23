import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { AppCard } from '@/components/app-card';
import { TimeInput } from '@/components/time-input';
import { useAppState } from '@/hooks/use-app-state';

export default function SettingsScreen() {
  const {
    settings,
    saveSettingsAndApply,
    reprogramReminders,
    resetDailyProgress,
  } = useAppState();

  const [weightValue, setWeightValue] = useState('70');
  const [wakeTime, setWakeTime] = useState('07:00');
  const [sleepTime, setSleepTime] = useState('23:00');
  const [remindersEnabled, setRemindersEnabled] = useState(true);

  useEffect(() => {
    if (!settings) {
      return;
    }

    setWeightValue(String(settings.weightKg));
    setWakeTime(settings.wakeTime);
    setSleepTime(settings.sleepTime);
    setRemindersEnabled(settings.remindersEnabled);
  }, [settings]);

  if (!settings) {
    return null;
  }

  const handleSave = async () => {
    const weightKg = Number(weightValue);
    if (!Number.isFinite(weightKg) || weightKg < 30 || weightKg > 250) {
      Alert.alert('Peso invalido', 'Ingresa un valor entre 30 y 250 kg.');
      return;
    }

    try {
      await saveSettingsAndApply({
        weightKg,
        wakeTime,
        sleepTime,
        remindersEnabled,
      });
      Alert.alert('Listo', 'Configuracion actualizada y recordatorios reprogramados.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo actualizar';
      Alert.alert('Error', message);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <AppCard>
        <Text style={styles.label}>Peso (kg)</Text>
        <TextInput
          value={weightValue}
          onChangeText={setWeightValue}
          keyboardType="numeric"
          style={styles.input}
        />

        <TimeInput label="Hora de despertar" value={wakeTime} onChange={setWakeTime} />
        <TimeInput label="Hora de dormir" value={sleepTime} onChange={setSleepTime} />

        <View style={styles.toggleRow}>
          <Text style={styles.label}>Recordatorios activos</Text>
          <Switch value={remindersEnabled} onValueChange={setRemindersEnabled} />
        </View>
      </AppCard>

      <AppButton label="Guardar cambios" onPress={handleSave} />
      <View style={styles.gap}>
        <AppButton label="Reprogramar recordatorios" onPress={reprogramReminders} variant="secondary" />
      </View>
      <View style={styles.gap}>
        <AppButton label="Restablecer progreso del dia" onPress={resetDailyProgress} variant="danger" />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: '#f4f9ff',
  },
  label: {
    fontWeight: '600',
    marginBottom: 8,
    color: '#1f2937',
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 12,
  },
  toggleRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  gap: {
    marginTop: 10,
  },
});
