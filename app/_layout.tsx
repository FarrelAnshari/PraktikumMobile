import React, { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Stack, useRootNavigationState, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AuthProvider, useAuth } from '../context/AuthContext';
import { NotificationProvider } from '../context/NotificationContext';
import { globalStyles, palette } from '../styles';

function RootLayoutNav() {
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();

  useEffect(() => {
    if (isLoading || !rootNavigationState?.key) {
      return;
    }

    const isLoginRoute = segments[0] === 'login';

    if (!session && !isLoginRoute) {
      router.replace('/login');
    } else if (session && isLoginRoute) {
      router.replace('/(tabs)');
    }
  }, [session, isLoading, segments, rootNavigationState?.key, router]);

  if (isLoading) {
    return (
      <>
        <StatusBar style="dark" />
        <View style={globalStyles.loadingContainer}>
          <ActivityIndicator size="large" color={palette.primary} />
          <Text
            style={{
              marginTop: 12,
              color: palette.inkSecondary,
              fontSize: 13,
              fontWeight: '600',
            }}
          >
            Memeriksa sesi tersimpan...
          </Text>
        </View>
      </>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: palette.surface,
          },
          headerTintColor: palette.ink,
          headerTitleStyle: {
            fontWeight: '800',
          },
          headerShadowVisible: false,
          contentStyle: {
            backgroundColor: palette.canvas,
          },
        }}
      >
        <Stack.Screen
          name="(tabs)"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="login"
          options={{
            title: 'Masuk Akun Pengguna',
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="area/[id]"
          options={{
            title: 'Detail Area Parkir',
          }}
        />

        <Stack.Screen
          name="vehicles/[id]"
          options={{
            title: 'Spesifikasi Kendaraan',
          }}
        />

        <Stack.Screen
          name="vehicles/promise-demo"
          options={{
            title: 'Demo Promise (.then / .catch)',
          }}
        />

        <Stack.Screen
          name="modal/ticket"
          options={{
            title: 'E-Tiket Parkir',
            presentation: 'modal',
            headerStyle: { backgroundColor: palette.primary },
            headerTintColor: '#FFFFFF',
          }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <RootLayoutNav />
      </NotificationProvider>
    </AuthProvider>
  );
}
