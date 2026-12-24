import React, { useState } from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';

import { useAuth } from '../../context/AuthContext';
import { palette } from '../../styles';

export default function TabsLayout() {
  const { user, signOut } = useAuth();
  const { width } = useWindowDimensions();
  const isCompact = width < 560;

  const [profileModalVisible, setProfileModalVisible] = useState(false);

  const fullName =
    (user?.user_metadata?.full_name as string | undefined)?.trim() ||
    user?.email?.split('@')[0] ||
    'Pengguna';

  const nameParts = fullName.split(/[\s._-]+/).filter(Boolean);
  const initials =
    nameParts.length >= 2
      ? `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase()
      : fullName.slice(0, 2).toUpperCase();

  const rawFirst = nameParts[0] || fullName;
  const firstName = rawFirst.charAt(0).toUpperCase() + rawFirst.slice(1);
  const showCompactLabel = firstName.length <= 10;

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
    <>
      <Tabs
        screenOptions={{
          headerTitleAlign: 'left',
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
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: isCompact ? 6 : 8,
                marginRight: isCompact ? 10 : 14,
              }}
            >
              <TouchableOpacity
                onPress={() => setProfileModalVisible(true)}
                activeOpacity={0.75}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 7,
                  backgroundColor: palette.surfaceTint,
                  borderWidth: 1,
                  borderColor: palette.border,
                  paddingLeft: 4,
                  paddingRight: isCompact && !showCompactLabel ? 4 : 10,
                  paddingVertical: 4,
                  borderRadius: 999,
                  maxWidth: isCompact ? 140 : 260,
                }}
              >
                <View
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 13,
                    backgroundColor: palette.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text
                    style={{
                      color: '#FFFFFF',
                      fontSize: 11,
                      fontWeight: '800',
                      letterSpacing: 0.4,
                    }}
                  >
                    {initials}
                  </Text>
                </View>

                {!isCompact ? (
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: palette.ink,
                    }}
                  >
                    {fullName}
                  </Text>
                ) : showCompactLabel ? (
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: palette.ink,
                    }}
                  >
                    {firstName}
                  </Text>
                ) : null}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleLogout}
                accessibilityLabel="Keluar akun"
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                  backgroundColor: palette.dangerSoft,
                  width: isCompact ? 34 : undefined,
                  height: isCompact ? 34 : undefined,
                  paddingHorizontal: isCompact ? 0 : 10,
                  paddingVertical: isCompact ? 0 : 7,
                  borderRadius: isCompact ? 999 : 8,
                  borderWidth: 1,
                  borderColor: palette.dangerBorder,
                }}
                activeOpacity={0.75}
              >
                <Ionicons name="log-out-outline" size={15} color={palette.danger} />
                {!isCompact ? (
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: palette.danger }}>
                    Keluar
                  </Text>
                ) : null}
              </TouchableOpacity>
            </View>
          ),
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Area Parkir',
            headerTitle: 'PARKIN',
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
            headerTitle: 'Check-In',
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
            headerTitle: 'Kendaraan',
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

        <Tabs.Screen
          name="notifications"
          options={{
            title: 'Notifikasi',
            headerTitle: 'Notifikasi PARKIN',
            tabBarLabel: 'Notifikasi',
            tabBarIcon: ({ focused, size }) => (
              <Ionicons
                name={focused ? 'notifications' : 'notifications-outline'}
                size={size - 2}
                color={focused ? palette.primary : palette.inkMuted}
              />
            ),
          }}
        />
      </Tabs>

      <Modal
        visible={profileModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setProfileModalVisible(false)}
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: 'rgba(24, 32, 30, 0.55)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}
          onPress={() => setProfileModalVisible(false)}
        >
          <Pressable
            onPress={() => {}}
            style={{
              width: '100%',
              maxWidth: 360,
              backgroundColor: palette.surface,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: palette.border,
              padding: 22,
              alignItems: 'center',
            }}
          >
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: palette.primary,
                borderWidth: 2,
                borderColor: palette.accent,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12,
              }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 20, fontWeight: '800' }}>
                {initials}
              </Text>
            </View>

            <Text
              style={{
                fontSize: 17,
                fontWeight: '800',
                color: palette.ink,
                textAlign: 'center',
              }}
            >
              {fullName}
            </Text>

            {user?.email ? (
              <Text
                style={{
                  fontSize: 12.5,
                  color: palette.inkMuted,
                  marginTop: 3,
                  textAlign: 'center',
                }}
              >
                {user.email}
              </Text>
            ) : null}

            <View
              style={{
                marginTop: 12,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: palette.successSoft,
                borderWidth: 1,
                borderColor: palette.successBorder,
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
              }}
            >
              <Ionicons name="shield-checkmark-outline" size={13} color={palette.success} />
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: palette.success }}>
                Sesi Aktif • Supabase Auth
              </Text>
            </View>

            <View
              style={{
                flexDirection: 'row',
                gap: 10,
                width: '100%',
                marginTop: 20,
              }}
            >
              <TouchableOpacity
                onPress={() => {
                  setProfileModalVisible(false);
                  void handleLogout();
                }}
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  backgroundColor: palette.dangerSoft,
                  borderWidth: 1,
                  borderColor: palette.dangerBorder,
                  paddingVertical: 11,
                  borderRadius: 10,
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="log-out-outline" size={15} color={palette.danger} />
                <Text style={{ fontSize: 13, fontWeight: '700', color: palette.danger }}>
                  Keluar Akun
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setProfileModalVisible(false)}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: palette.primary,
                  paddingVertical: 11,
                  borderRadius: 10,
                }}
                activeOpacity={0.85}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>
                  Tutup
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
