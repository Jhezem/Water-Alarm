import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';

import { AppButton } from '@/components/app-button';
import { AppCard } from '@/components/app-card';
import { ProgressBar } from '@/components/progress-bar';
import { useAppState } from '@/hooks/use-app-state';
import { formatTime } from '@/utils/date';

export default function HomeScreen() {
  const { settings, stats, progress, nextReminder, incrementIntake } = useAppState();

  if (!settings || !stats) {
    return null;
  }

  const consumedMl = progress.dailyIntakeMl;
  const progressText = `${consumedMl} / ${stats.dailyMl} ml`;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <AppCard>
        <Text style={styles.cardTitle}>Meta diaria</Text>
        <Text style={styles.value}>{stats.dailyLiters.toFixed(2)} L</Text>
      </AppCard>

      <AppCard>
        <Text style={styles.cardTitle}>Tomas planificadas</Text>
        <Text style={styles.value}>{stats.reminderCount} recordatorios</Text>
        <Text style={styles.meta}>Por toma: {stats.mlPerReminder} ml</Text>
      </AppCard>

      <AppCard>
        <Text style={styles.cardTitle}>Proxima alarma</Text>
        <Text style={styles.value}>{nextReminder ? formatTime(nextReminder) : 'Sin alarmas'}</Text>
      </AppCard>

      <AppCard>
        <Text style={styles.cardTitle}>Progreso de hoy</Text>
        <Text style={styles.meta}>{progressText}</Text>
        <View style={styles.progressTop}>
          <ProgressBar value={consumedMl} max={stats.dailyMl} />
        </View>
      </AppCard>

      <AppButton label="Tome agua" onPress={incrementIntake} />

      <View style={styles.linkWrap}>
        <Link href="/settings" style={styles.link}>
          Ir a Settings
        </Link>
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
  cardTitle: {
    color: '#3f4f63',
    fontWeight: '600',
    marginBottom: 6,
  },
  value: {
    fontSize: 24,
    color: '#0b2545',
    fontWeight: '700',
  },
  meta: {
    marginTop: 4,
    color: '#334155',
  },
  progressTop: {
    marginTop: 12,
  },
  linkWrap: {
    marginTop: 16,
    alignItems: 'center',
  },
  link: {
    color: '#0077b6',
    fontWeight: '600',
  },
});
