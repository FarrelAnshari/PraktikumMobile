import React, { useState } from 'react';
import {
  RefreshControl,
  SafeAreaView,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { LocalNotificationCard } from '../../components/LocalNotificationCard';
import { RemotePushCard } from '../../components/RemotePushCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { useNotifications } from '../../context/NotificationContext';
import { globalStyles, palette } from '../../styles';

/**
 * Dedicated Notifications tab for managing local reminders, daily alerts,
 * Expo Push Token registration (FCM v1), and in-app payload routing logs.
 */
export default function NotificationsTabScreen() {
  const { refreshScheduled } = useNotifications();
  const { width } = useWindowDimensions();
  const isWide = width >= 920;

  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshScheduled();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <SafeAreaView style={globalStyles.container}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void handleRefresh();
            }}
            tintColor={palette.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <ScreenContainer maxWidth={isWide ? 980 : 620}>
          <View
            style={{
              backgroundColor: palette.primary,
              borderRadius: 16,
              padding: 16,
              marginBottom: 16,
              borderBottomWidth: 4,
              borderBottomColor: palette.accent,
            }}
          >
            <Text style={{ fontSize: 18, fontWeight: '800', color: '#FFFFFF' }}>
              Pusat Notifikasi PARKIN
            </Text>
            <Text style={{ fontSize: 12, color: '#D3E5DD', marginTop: 4, lineHeight: 17 }}>
              Atur pengingat parkir lokal, jadwalkan notifikasi harian, daftarkan token push
              perangkat, dan pantau perutean notifikasi ke halaman PARKIN.
            </Text>
          </View>

          <View style={isWide ? { flexDirection: 'row', gap: 14, alignItems: 'flex-start' } : undefined}>
            <View style={isWide ? { flex: 1 } : undefined}>
              <LocalNotificationCard />
            </View>
            <View style={isWide ? { flex: 1 } : undefined}>
              <RemotePushCard />
            </View>
          </View>
        </ScreenContainer>
      </ScrollView>
    </SafeAreaView>
  );
}
