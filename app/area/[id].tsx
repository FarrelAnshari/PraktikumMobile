import React, { useCallback, useMemo, useState } from 'react';
import { SafeAreaView, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { ScreenContainer } from '../../components/ScreenContainer';
import { INITIAL_PARKING_AREAS } from '../../data/parkingAreas';
import { fetchParkingTickets } from '../../services/supabaseParkingService';
import { globalStyles, palette } from '../../styles';
import type { ParkingTicket } from '../../types/database';
import { computeDynamicParkingAreas, formatRupiah } from '../../utils/helpers';

export default function AreaDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [tickets, setTickets] = useState<ParkingTicket[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      fetchParkingTickets()
        .then((data) => {
          if (active) setTickets(data);
        })
        .catch(() => {
          // Gunakan baseline jika gagal mengambil tiket
        });
      return () => {
        active = false;
      };
    }, [])
  );

  const dynamicAreas = useMemo(
    () => computeDynamicParkingAreas(INITIAL_PARKING_AREAS, tickets),
    [tickets]
  );

  const area = dynamicAreas.find((item) => item.id === id);

  const handleKembali = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  if (!area) {
    return (
      <View style={globalStyles.loadingContainer}>
        <Text style={[globalStyles.title, { color: palette.danger }]}>
          Area Parkir Tidak Ditemukan
        </Text>
        <TouchableOpacity
          style={[globalStyles.primaryButton, { marginTop: 14 }]}
          onPress={handleKembali}
        >
          <Text style={globalStyles.primaryButtonText}>Kembali ke Dashboard</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const sisaSlot = Math.max(0, area.kapasitasTotal - area.slotTerisi);
  const occupancy = Math.round((area.slotTerisi / area.kapasitasTotal) * 100);
  const statusColor =
    area.status === 'Penuh'
      ? palette.danger
      : area.status === 'Ramai'
        ? palette.warning
        : palette.success;
  const statusBg =
    area.status === 'Penuh'
      ? palette.dangerSoft
      : area.status === 'Ramai'
        ? palette.warningSoft
        : palette.successSoft;
  const isMobil = area.tipeKendaraan === 'Mobil';

  return (
    <SafeAreaView style={globalStyles.container}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <ScreenContainer maxWidth={760}>
          <View
            style={[
              globalStyles.card,
              { marginHorizontal: 0, borderLeftWidth: 5, borderLeftColor: statusColor },
            ]}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View
                style={{
                  backgroundColor: isMobil ? palette.mobilSoft : palette.motorSoft,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 6,
                }}
              >
                <Text
                  style={{
                    fontWeight: '800',
                    fontSize: 11.5,
                    color: isMobil ? palette.mobil : palette.motor,
                  }}
                >
                  Khusus {area.tipeKendaraan}
                </Text>
              </View>

              <View
                style={{
                  backgroundColor: statusBg,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 8,
                }}
              >
                <Text style={{ color: statusColor, fontWeight: '800', fontSize: 12 }}>
                  Status: {area.status}
                </Text>
              </View>
            </View>

            <Text style={[globalStyles.title, { fontSize: 20, marginTop: 12 }]}>
              {area.namaArea}
            </Text>
            <Text style={[globalStyles.subtitle, { fontSize: 13, marginTop: 4 }]}>
              Lokasi: {area.lokasiGedung || 'Kampus Utama'} (Lantai {area.lantai || 1})
            </Text>

            <View style={{ marginVertical: 16 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                <Text style={{ fontSize: 12, color: palette.inkMuted }}>Okupansi Saat Ini</Text>
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: statusColor }}>
                  {occupancy}% ({area.slotTerisi}/{area.kapasitasTotal} slot)
                </Text>
              </View>
              <View
                style={{
                  height: 8,
                  backgroundColor: palette.surfaceMuted,
                  borderRadius: 4,
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    height: '100%',
                    width: `${Math.min(occupancy, 100)}%`,
                    backgroundColor: statusColor,
                  }}
                />
              </View>
            </View>

            <View
              style={{
                backgroundColor: palette.surfaceTint,
                padding: 14,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: palette.border,
                gap: 8,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 12.5, color: palette.inkMuted }}>Tarif Parkir</Text>
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: palette.ink }}>
                  {formatRupiah(area.tarifPerJam || 2000)} / jam
                </Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 12.5, color: palette.inkMuted }}>Sisa Slot Kosong</Text>
                <Text style={{ fontSize: 13, fontWeight: '800', color: statusColor }}>
                  {sisaSlot} slot
                </Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 12.5, color: palette.inkMuted }}>Jenis Kendaraan</Text>
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: palette.ink }}>
                  Khusus {area.tipeKendaraan}
                </Text>
              </View>
            </View>
          </View>

          <View style={{ gap: 10, marginTop: 10 }}>
            <TouchableOpacity
              style={globalStyles.primaryButton}
              onPress={() => router.push('/modal/ticket')}
              activeOpacity={0.85}
            >
              <Ionicons name="ticket-outline" size={16} color="#FFFFFF" />
              <Text style={globalStyles.primaryButtonText}>Lihat Contoh E-Tiket (Modal)</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={globalStyles.secondaryButton}
              onPress={handleKembali}
              activeOpacity={0.85}
            >
              <Text style={globalStyles.secondaryButtonText}>Kembali ke Daftar Area</Text>
            </TouchableOpacity>
          </View>
        </ScreenContainer>
      </ScrollView>
    </SafeAreaView>
  );
}
