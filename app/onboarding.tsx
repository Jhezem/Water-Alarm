import { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppButton } from '@/components/app-button';
import { AppCard } from '@/components/app-card';
import { TimeInput } from '@/components/time-input';
import { useAppState } from '@/hooks/use-app-state';
import {
  buildReminderSchedule,
  calculateDailyWaterLitersFromFrankSuarez,
  computeAwakeWindowMinutes,
} from '@/utils/hydration';

export default function OnboardingScreen() {
  const router = useRouter();
  const { saveSettingsAndApply } = useAppState();

  const [step, setStep] = useState(1);
  const [weightValue, setWeightValue] = useState('70');
  const [wakeTime, setWakeTime] = useState('07:00');
  const [sleepTime, setSleepTime] = useState('23:00');
  const [remindersEnabled, setRemindersEnabled] = useState(true);

  const weightKg = Number(weightValue);
  const isWeightValid = Number.isFinite(weightKg) && weightKg >= 30 && weightKg <= 250;

  const preview = useMemo(() => {
    if (!isWeightValid) {
      return null;
    }

    const dailyLiters = calculateDailyWaterLitersFromFrankSuarez(weightKg);
    const { reminderCount } = buildReminderSchedule(wakeTime, sleepTime);
    const totalMl = Math.round(dailyLiters * 1000);
    const mlPerReminder = Math.round(totalMl / reminderCount);

    return { dailyLiters, reminderCount, mlPerReminder };
  }, [isWeightValid, sleepTime, wakeTime, weightKg]);

  const handleContinue = () => {
    if (step === 1) {
      if (!isWeightValid) {
        Alert.alert('Peso invalido', 'Ingresa un valor entre 30 y 250 kg.');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      const awakeMinutes = computeAwakeWindowMinutes(wakeTime, sleepTime);
      if (awakeMinutes < 60) {
        Alert.alert('Horario invalido', 'El lapso despierto debe ser de al menos 60 minutos.');
        return;
      }
      setStep(3);
    }
  };

  const handleSave = async () => {
    if (!isWeightValid || !preview) {
      return;
    }

    try {
      await saveSettingsAndApply({
        weightKg,
        wakeTime,
        sleepTime,
        remindersEnabled,
      });
      router.replace('/home');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo guardar la configuracion';
      Alert.alert('Error', message);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>Water Alarm</Text>
      <Text style={styles.subtitle}>Configura tus recordatorios de hidratacion</Text>

      <AppCard>
        <Text style={styles.step}>Paso {step} de 3</Text>

        {step === 1 ? (
          <View>
            <Text style={styles.label}>Peso (kg)</Text>
            <TextInput
              value={weightValue}
              onChangeText={setWeightValue}
              keyboardType="numeric"
              placeholder="Ej. 70"
              style={styles.input}
            />
            <Text style={styles.helper}>Rango permitido: 30 a 250 kg</Text>
          </View>
        ) : null}

        {step === 2 ? (
          <View>
            <TimeInput label="Hora de despertar" value={wakeTime} onChange={setWakeTime} />
            <TimeInput label="Hora de dormir" value={sleepTime} onChange={setSleepTime} />
            <Text style={styles.helper}>Se permite cruce de medianoche (ejemplo: 22:00 a 06:00)</Text>
          </View>
        ) : null}

        {step === 3 ? (
          <View>
            <View style={styles.rowBetween}>
              <Text style={styles.label}>Activar recordatorios</Text>
              <Switch value={remindersEnabled} onValueChange={setRemindersEnabled} />
            </View>

            {preview ? (
              <View style={styles.preview}>
                <Text style={styles.previewItem}>Meta diaria: {preview.dailyLiters.toFixed(2)} L</Text>
                <Text style={styles.previewItem}>Recordatorios: {preview.reminderCount}</Text>
                <Text style={styles.previewItem}>Por toma: {preview.mlPerReminder} ml</Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </AppCard>

      {step < 3 ? (
        <AppButton label="Continuar" onPress={handleContinue} />
      ) : (
        <AppButton label="Guardar y activar" onPress={handleSave} />
      )}

      {step > 1 ? (
        <View style={styles.backAction}>
          <AppButton label="Volver" onPress={() => setStep(step - 1)} variant="secondary" />
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: '#f4f9ff',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0b2545',
  },
  subtitle: {
    marginTop: 6,
    marginBottom: 16,
    color: '#3f4f63',
  },
  step: {
    marginBottom: 16,
    color: '#0077b6',
    fontWeight: '700',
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
  },
  helper: {
    marginTop: 8,
    color: '#6b7280',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  preview: {
    marginTop: 16,
    gap: 8,
  },
  previewItem: {
    fontSize: 16,
    color: '#0f172a',
  },
  backAction: {
    marginTop: 12,
  },
});
