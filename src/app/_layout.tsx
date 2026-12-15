import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../lib/theme';

export default function Layout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.panel },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Bugsopedia' }} />
        <Stack.Screen name="result" options={{ title: 'New discovery', presentation: 'modal' }} />
        <Stack.Screen name="entry/[id]" options={{ title: 'Entry' }} />
      </Stack>
    </>
  );
}
