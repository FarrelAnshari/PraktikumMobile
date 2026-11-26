import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { ScreenContainer } from '../../components/ScreenContainer';
import { fetchVehiclesWithPromise } from '../../services/vehicleService';
import { globalStyles, palette } from '../../styles';
import { VehicleItem } from '../../types/vehicle';

export default function PromiseDemoScreen() {
  const router = useRouter();

  const [dataList, setDataList] = useState<VehicleItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [logStatus, setLogStatus] = useState<string>('Memulai pemanggilan Promise...');

  const executePromiseFetch = () => {
    setIsLoading(true);
    setErrorMessage(null);
    setLogStatus('Menjalankan fetchVehiclesWithPromise()...');

    fetchVehiclesWithPromise()
      .then((items: VehicleItem[]) => {
        setDataList(items);
        setLogStatus(`RESOLVE Berhasil! Diterima ${items.length} item data dari API.`);
        setIsLoading(false);
      })
      .catch((error: unknown) => {
        setErrorMessage(
          error instanceof Error ? error.message : String(error || 'Terjadi kegagalan Promise.')
        );
        setLogStatus('REJECT Terjadi! Kesalahan ditangkap oleh blok .catch().');
        setIsLoading(false);
      });
  };

  useEffect(() => {
    executePromiseFetch();
  }, []);

  return (
    <SafeAreaView style={globalStyles.container}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <ScreenContainer maxWidth={760}>
          <View
            style={{
              backgroundColor: palette.primary,
              borderRadius: 14,
              padding: 18,
              borderBottomWidth: 3,
              borderBottomColor: palette.accent,
              marginBottom: 14,
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '800' }}>
              Demonstrasi Promise: resolve, reject, &amp; .then()
            </Text>
            <Text style={{ fontSize: 12.5, color: '#D3E5DD', marginTop: 4, lineHeight: 18 }}>
              Halaman ini mendemonstrasikan konsumsi Promise menggunakan rantai .then() dan .catch() secara eksplisit.
            </Text>
            <View
              style={{
                marginTop: 12,
                padding: 10,
                backgroundColor: 'rgba(255,255,255,0.12)',
                borderRadius: 8,
              }}
            >
              <Text style={{ fontSize: 11.5, color: '#FBF3E2', fontFamily: 'monospace' }}>
                Status: {logStatus}
              </Text>
            </View>
          </View>

          {isLoading ? (
            <View style={{ paddingVertical: 30, alignItems: 'center' }}>
              <ActivityIndicator size="large" color={palette.primary} />
              <Text style={[globalStyles.subtitle, { marginTop: 10 }]}>
                Menunggu penyelesaian Promise...
              </Text>
            </View>
          ) : null}

          {errorMessage ? (
            <View style={[globalStyles.errorContainer, { margin: 0, marginBottom: 12 }]}>
              <Text style={[globalStyles.title, { color: palette.danger }]}>Reject Error</Text>
              <Text style={globalStyles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {!isLoading && !errorMessage ? (
            <View style={{ marginVertical: 4 }}>
              <Text style={[globalStyles.title, { fontSize: 14, marginBottom: 8 }]}>
                Data Berhasil Diselesaikan via .then() ({dataList.length} Kendaraan):
              </Text>

              {dataList.map((item, idx) => (
                <View
                  key={item.id}
                  style={[
                    globalStyles.card,
                    {
                      marginHorizontal: 0,
                      padding: 12,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                    },
                  ]}
                >
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: palette.primarySoft,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ fontWeight: '800', color: palette.primary }}>{idx + 1}</Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={[globalStyles.title, { fontSize: 13.5 }]}>{item.title}</Text>
                    <Text style={globalStyles.subtitle}>
                      Merk: {item.brand || '-'} | Stok: {item.stock} unit | Status:{' '}
                      {item.availabilityStatus || 'Tersedia'}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          <View style={{ gap: 8, marginTop: 14 }}>
            <TouchableOpacity
              style={globalStyles.primaryButton}
              onPress={executePromiseFetch}
              disabled={isLoading}
            >
              <Text style={globalStyles.primaryButtonText}>
                Eksekusi Ulang Promise (.then() / .catch())
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={globalStyles.secondaryButton}
              onPress={() => router.back()}
            >
              <Text style={globalStyles.secondaryButtonText}>Kembali</Text>
            </TouchableOpacity>
          </View>
        </ScreenContainer>
      </ScrollView>
    </SafeAreaView>
  );
}
