import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Alert, Platform, Text, TouchableOpacity, View } from 'react-native';

import { useAuth } from '../../context/AuthContext';
import { palette } from '../../styles';

export default function TabsLayout() {
  const { user, signOut } = useAuth();

  const displayName =
    (user?.user_metadata?.full_name as string | undefined)?.trim() ||
    user?.email?.split('@')[0] ||
    'Pengguna';

  const handleLogout = async () => {
    if (Platform.OS === 'web') {
      const confirmLogout =
        typeof window !== 'undefined'
          ? window.confirm('Apakah Anda yakin ingin keluar dari akun?')
          : true;
      if (confirmLogout) {
        await signOut();
      }
      return;
    }

    Alert.alert('Konfirmasi Keluar', 'Apakah Anda yakin ingin keluar dari akun?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Keluar',
        style: 'destructive',
        onPress: () => {
          void signOut();
        },
      },
    ]);
  };

  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: palette.surface,
          borderBottomWidth: 1,
          borderBottomColor: palette.border,
        },
        headerTitleStyle: {
          fontWeight: '800',
          fontSize: 16,
          color: palette.ink,
        },
        headerShadowVisible: false,
        tabBarActiveTintColor: palette.primary,
        tabBarInactiveTintColor: palette.inkMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
        tabBarStyle: {
          backgroundColor: palette.surface,
          borderTopColor: palette.border,
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 86 : 64,
          paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          paddingTop: 6,
        },
        headerRight: () => (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginRight: 14 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                backgroundColor: palette.surfaceTint,
                borderWidth: 1,
                borderColor: palette.border,
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                maxWidth: 150,
              }}
            >
              <Ionicons name="person-circle-outline" size={14} color={palette.primary} />
              <Text
                numberOfLines={1}
                style={{ fontSize: 11.5, fontWeight: '700', color: palette.inkSecondary }}
              >
                {displayName}
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleLogout}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                backgroundColor: palette.dangerSoft,
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 8,
                borderWidth: 1,
                borderColor: palette.dangerBorder,
              }}
              activeOpacity={0.7}
            >
              <Ionicons name="log-out-outline" size={13} color={palette.danger} />
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: palette.danger }}>
                Keluar
              </Text>
            </TouchableOpacity>
          </View>
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Area Parkir',
          headerTitle: 'PARKIN — Okupansi Kampus',
          tabBarLabel: 'Area Parkir',
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? 'map' : 'map-outline'}
              size={size - 2}
              color={focused ? palette.primary : palette.inkMuted}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="checkin"
        options={{
          title: 'Check-In',
          headerTitle: 'Gerbang Masuk & Riwayat Tiket',
          tabBarLabel: 'Check-In',
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? 'ticket' : 'ticket-outline'}
              size={size - 2}
              color={focused ? palette.primary : palette.inkMuted}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="vehicles"
        options={{
          title: 'Kendaraan',
          headerTitle: 'Garasi Saya & Katalog API',
          tabBarLabel: 'Kendaraan',
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? 'car-sport' : 'car-sport-outline'}
              size={size - 2}
              color={focused ? palette.primary : palette.inkMuted}
            />
          ),
        }}
      />
    </Tabs>
  );
}
