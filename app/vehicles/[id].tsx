import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { ScreenContainer } from '../../components/ScreenContainer';
import { getVehicleById } from '../../services/vehicleService';
import { globalStyles, palette } from '../../styles';
import { VehicleItem } from '../../types/vehicle';

export default function VehicleDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [vehicle, setVehicle] = useState<VehicleItem | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      void loadDetail(id);
    }
  }, [id]);

  const loadDetail = async (vehicleId: string) => {
    try {
      setLoading(true);
      setError(null);
      const data = await getVehicleById(vehicleId);
      setVehicle(data);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat detail kendaraan dari External API.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={globalStyles.loadingContainer}>
        <ActivityIndicator size="large" color={palette.primary} />
        <Text style={[globalStyles.title, { fontSize: 13.5, marginTop: 10 }]}>
          Mengambil spesifikasi unit (ID: {id})...
        </Text>
      </View>
    );
  }

  if (error || !vehicle) {
    return (
      <View style={globalStyles.loadingContainer}>
        <View style={globalStyles.errorContainer}>
          <Text style={[globalStyles.title, { color: palette.danger }]}>Pemberitahuan</Text>
          <Text style={[globalStyles.errorText, { textAlign: 'center', marginTop: 4 }]}>
            {error || 'Unit kendaraan tidak ditemukan di server.'}
          </Text>
        </View>
        <TouchableOpacity style={globalStyles.primaryButton} onPress={() => router.back()}>
          <Text style={globalStyles.primaryButtonText}>Kembali ke Katalog</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={globalStyles.container}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <ScreenContainer maxWidth={760}>
          {vehicle.thumbnail ? (
            <Image
              source={{ uri: vehicle.thumbnail }}
              style={{
                width: '100%',
                height: 220,
                borderRadius: 14,
                backgroundColor: palette.surfaceMuted,
                borderWidth: 1,
                borderColor: palette.border,
                marginBottom: 14,
              }}
              resizeMode="cover"
            />
          ) : (
            <View
              style={{
                width: '100%',
                height: 140,
                borderRadius: 14,
                backgroundColor: palette.surfaceTint,
                borderWidth: 1,
                borderColor: palette.border,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 14,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: palette.inkMuted }}>
                Foto unit tidak tersedia
              </Text>
            </View>
          )}

          <View style={[globalStyles.card, { marginHorizontal: 0 }]}>
            <Text style={[globalStyles.title, { fontSize: 20 }]}>{vehicle.title}</Text>
            <Text style={[globalStyles.subtitle, { fontSize: 13, marginTop: 4 }]}>
              Merk: <Text style={{ fontWeight: '700', color: palette.ink }}>{vehicle.brand || '-'}</Text>{' '}
              | SKU: {vehicle.sku}
            </Text>

            <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 12, gap: 8 }}>
              <View
                style={{
                  backgroundColor: palette.primarySoft,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: palette.primaryBorder,
                }}
              >
                <Text style={{ color: palette.primary, fontWeight: '800', fontSize: 12 }}>
                  Status: {vehicle.availabilityStatus || 'Aktif'}
                </Text>
              </View>
              <View
                style={{
                  backgroundColor: palette.surfaceTint,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: palette.border,
                }}
              >
                <Text style={{ color: palette.inkSecondary, fontWeight: '700', fontSize: 12 }}>
                  Stok Unit: {vehicle.stock}
                </Text>
              </View>
            </View>

            <Text style={[globalStyles.subtitle, { lineHeight: 19, color: palette.inkSecondary }]}>
              {vehicle.description}
            </Text>
          </View>

          {vehicle.dimensions ? (
            <View style={[globalStyles.card, { marginHorizontal: 0 }]}>
              <Text style={[globalStyles.title, { fontSize: 14, marginBottom: 10 }]}>
                Dimensi Fisik Unit
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={globalStyles.statBox}>
                  <Text style={globalStyles.statValue}>{vehicle.dimensions.width}</Text>
                  <Text style={globalStyles.statLabel}>Lebar (cm)</Text>
                </View>
                <View style={globalStyles.statBox}>
                  <Text style={globalStyles.statValue}>{vehicle.dimensions.height}</Text>
                  <Text style={globalStyles.statLabel}>Tinggi (cm)</Text>
                </View>
                <View style={globalStyles.statBox}>
                  <Text style={globalStyles.statValue}>{vehicle.dimensions.depth}</Text>
                  <Text style={globalStyles.statLabel}>Panjang (cm)</Text>
                </View>
              </View>
            </View>
          ) : null}

          <View style={[globalStyles.card, { marginHorizontal: 0, gap: 8 }]}>
            <Text style={{ fontSize: 12.5, color: palette.inkMuted }}>
              Status Ketersediaan:{' '}
              <Text style={{ fontWeight: '700', color: palette.success }}>
                {vehicle.availabilityStatus}
              </Text>
            </Text>
            <Text style={{ fontSize: 12.5, color: palette.inkMuted }}>
              Garansi Resmi:{' '}
              <Text style={{ fontWeight: '700', color: palette.ink }}>
                {vehicle.warrantyInformation || '-'}
              </Text>
            </Text>
            <Text style={{ fontSize: 12.5, color: palette.inkMuted }}>
              Ketentuan Distribusi:{' '}
              <Text style={{ fontWeight: '700', color: palette.ink }}>
                {vehicle.shippingInformation || '-'}
              </Text>
            </Text>
          </View>

          <TouchableOpacity
            style={[globalStyles.secondaryButton, { marginTop: 10 }]}
            onPress={() => router.back()}
            activeOpacity={0.8}
          >
            <Text style={globalStyles.secondaryButtonText}>Kembali ke Katalog Kendaraan</Text>
          </TouchableOpacity>
        </ScreenContainer>
      </ScrollView>
    </SafeAreaView>
  );
}
