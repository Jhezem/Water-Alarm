import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { initializeAds } from "@/services/ads";
import { AppStateProvider } from "@/hooks/use-app-state";
import { LanguageProvider, useLanguage } from "@/hooks/use-language";
import { AppThemeProvider, useAppTheme } from "@/theme";

function RootNavigator() {
  const theme = useAppTheme();
  const { isLanguageReady } = useLanguage();

  if (!isLanguageReady) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme.colors.background,
        }}
      >
        <ActivityIndicator color={theme.colors.accent} size="large" />
      </View>
    );
  }

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" options={{ title: "Onboarding" }} />
        <Stack.Screen name="home" options={{ title: "Water Alarm" }} />
        <Stack.Screen name="stats" options={{ title: "Stats" }} />
        <Stack.Screen name="alerts" options={{ title: "Alerts" }} />
        <Stack.Screen name="settings" />
      </Stack>
      <StatusBar style={theme.mode === "dark" ? "light" : "dark"} />
    </>
  );
}

export default function RootLayout() {
  useEffect(() => {
    initializeAds();
  }, []);

  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <LanguageProvider>
          <AppStateProvider>
            <RootNavigator />
          </AppStateProvider>
        </LanguageProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}
