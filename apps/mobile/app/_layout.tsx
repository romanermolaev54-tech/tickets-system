import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuthStore } from '../src/stores/auth-store';
import { LoadingScreen } from '../src/components/LoadingScreen';

export default function RootLayout() {
  const { initialize, initialized, loading, session } = useAuthStore();

  useEffect(() => {
    initialize();
  }, []);

  if (!initialized || loading) {
    return <LoadingScreen />;
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        {session ? (
          <Stack.Screen name="(tabs)" />
        ) : (
          <Stack.Screen name="(auth)" />
        )}
        <Stack.Screen
          name="ticket/[id]"
          options={{
            headerShown: true,
            headerTitle: 'Заявка',
            headerBackTitle: 'Назад',
            headerTintColor: '#2563eb',
          }}
        />
      </Stack>
    </>
  );
}
