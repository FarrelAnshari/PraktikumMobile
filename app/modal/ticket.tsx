import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { LicensePlateBadge } from '../../components/LicensePlateBadge';
import { ScreenContainer } from '../../components/ScreenContainer';
import { globalStyles, palette } from '../../styles';

export default function TicketModal() {
  const router = useRouter();

  return (
    <View
      style={[
        globalStyles.container,
        { padding: 20, justifyContent: 'center', backgroundColor: palette.canvas },
      ]}
    >
      <ScreenContainer maxWidth={440}>
        <View style={[globalStyles.card, { marginHorizontal: 0, padding: 24, alignItems: 'center' }]}>
          <View
            style={{
              width: 46,
              height: 46,
              borderRadius: 10,
              backgroundColor: palette.primary,
              borderBottomWidth: 3,
              borderBottomColor: palette.accent,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 10,
            }}
          >
            <Ionicons name="ticket" size={22} color="#FFFFFF" />
          </View>

          <Text style={[globalStyles.title, { fontSize: 19, letterSpacing: 0.8 }]}>
            PARKIN E-TICKET
          </Text>
          <Text style={globalStyles.subtitle}>Tiket Digital Akses Gerbang Kampus</Text>

          <View
            style={{
              backgroundColor: palette.surfaceTint,
              borderRadius: 14,
              borderWidth: 1.5,
              borderStyle: 'dashed',
              borderColor: palette.border,
              padding: 20,
              marginVertical: 18,
              alignItems: 'center',
              width: '100%',
              gap: 10,
            }}
          >
            <LicensePlateBadge plateNumber="N 4128 AAQ" size="lg" />
            <Text style={{ fontSize: 13, fontWeight: '800', color: palette.primary }}>
              PKN-202611-884102
            </Text>
          </View>

          <View
            style={{
              width: '100%',
              gap: 8,
              backgroundColor: palette.surfaceTint,
              padding: 12,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: palette.border,
              marginBottom: 18,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 12, color: palette.inkMuted }}>Kendaraan</Text>
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: palette.ink }}>
                Honda Vario 160
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 12, color: palette.inkMuted }}>Status Tiket</Text>
              <Text style={{ fontSize: 12, fontWeight: '800', color: palette.success }}>
                AKTIF
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[globalStyles.primaryButton, { width: '100%' }]}
            onPress={() => router.back()}
            activeOpacity={0.85}
          >
            <Text style={globalStyles.primaryButtonText}>Tutup Tiket</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    </View>
  );
}
