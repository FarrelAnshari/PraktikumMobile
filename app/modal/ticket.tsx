import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { LicensePlateBadge } from '../../components/LicensePlateBadge';
import { ScreenContainer } from '../../components/ScreenContainer';
import { useBiometricTicketAuth } from '../../hooks/useBiometricTicketAuth';
import { globalStyles, palette } from '../../styles';

const DEMO_TICKET_CODE = 'PKN-202611-884102';

export default function TicketModal() {
  const router = useRouter();
  const {
    biometricLabel,
    isAuthenticated,
    isAuthenticating,
    error,
    authenticate,
    simulateWebAuth,
    lock,
  } = useBiometricTicketAuth();

  const barcodeWidths = useMemo(() => {
    const widths: number[] = [];
    for (let i = 0; i < 32; i += 1) {
      widths.push(((DEMO_TICKET_CODE.charCodeAt(i % DEMO_TICKET_CODE.length) + i * 5) % 3) + 1);
    }
    return widths;
  }, []);

  return (
    <View
      style={[
        globalStyles.container,
        { padding: 20, justifyContent: 'center', backgroundColor: palette.canvas },
      ]}
    >
      <ScreenContainer maxWidth={440}>
        <View style={[globalStyles.clayCard, { padding: 24, alignItems: 'center' }]}>
          <View
            style={{
              width: 50,
              height: 50,
              borderRadius: 14,
              backgroundColor: isAuthenticated ? palette.primary : palette.accentSoft,
              borderWidth: 1,
              borderColor: isAuthenticated ? palette.primary : palette.accentBorder,
              borderBottomWidth: 3,
              borderBottomColor: isAuthenticated
                ? palette.clayPrimaryBottom
                : palette.clayAccentBottom,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 10,
            }}
          >
            <Ionicons
              name={isAuthenticated ? 'qr-code' : 'finger-print'}
              size={24}
              color={isAuthenticated ? '#FFFFFF' : palette.warning}
            />
          </View>

          <Text style={[globalStyles.title, { fontSize: 18.5, letterSpacing: 0.5 }]}>
            {isAuthenticated ? 'PARKIN E-TICKET' : 'VERIFIKASI TIKET KELUAR'}
          </Text>
          <Text style={[globalStyles.subtitle, { textAlign: 'center' }]}>
            {isAuthenticated
              ? 'Tiket Digital Akses Gerbang Keluar UMM'
              : 'Gunakan verifikasi sidik jari untuk menampilkan barcode tiket'}
          </Text>

          {!isAuthenticated ? (
            <View style={{ width: '100%', marginTop: 18, gap: 12 }}>
              <View style={[globalStyles.clayWell, { gap: 6 }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 12, color: palette.inkMuted }}>Kode Tiket</Text>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: palette.ink }}>
                    PKN-••••••
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 12, color: palette.inkMuted }}>Kendaraan</Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: palette.ink }}>
                    Honda Vario 160 (N 4128 AAQ)
                  </Text>
                </View>
              </View>

              {error ? (
                <View
                  style={{
                    backgroundColor: palette.dangerSoft,
                    borderColor: palette.dangerBorder,
                    borderWidth: 1,
                    borderRadius: 10,
                    padding: 10,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '600', color: palette.danger }}>
                    {error}
                  </Text>
                </View>
              ) : null}

              <TouchableOpacity
                style={[globalStyles.clayButtonPrimary, isAuthenticating && { opacity: 0.75 }]}
                onPress={() => {
                  void authenticate();
                }}
                disabled={isAuthenticating}
              >
                {isAuthenticating ? (
                  <>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text style={globalStyles.primaryButtonText}>Memverifikasi...</Text>
                  </>
                ) : (
                  <>
                    <Ionicons name="finger-print-outline" size={17} color="#FFFFFF" />
                    <Text style={globalStyles.primaryButtonText}>
                      Verifikasi {biometricLabel}
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              {Platform.OS === 'web' ? (
                <TouchableOpacity
                  style={globalStyles.clayButtonSecondary}
                  onPress={simulateWebAuth}
                >
                  <Text style={globalStyles.secondaryButtonText}>
                    Simulasi Verifikasi (Mode Web)
                  </Text>
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity
                onPress={() => router.back()}
                style={{ alignItems: 'center', paddingVertical: 6 }}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: palette.inkMuted }}>
                  Tutup
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ width: '100%', marginTop: 18, gap: 14 }}>
              <View
                style={[
                  globalStyles.clayWell,
                  {
                    backgroundColor: palette.surfaceTint,
                    alignItems: 'center',
                    gap: 10,
                    paddingVertical: 18,
                  },
                ]}
              >
                <LicensePlateBadge plateNumber="N 4128 AAQ" size="lg" />
                <View
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: palette.border,
                    paddingVertical: 10,
                    paddingHorizontal: 14,
                    width: '100%',
                    alignItems: 'center',
                  }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      height: 48,
                      gap: 2,
                    }}
                  >
                    {barcodeWidths.map((w, idx) => (
                      <View
                        key={idx}
                        style={{
                          width: w * 1.8,
                          height: idx % 4 === 0 ? 48 : 40,
                          backgroundColor: '#18201E',
                        }}
                      />
                    ))}
                  </View>
                  <Text
                    style={{
                      marginTop: 6,
                      fontSize: 12.5,
                      fontWeight: '800',
                      letterSpacing: 1.5,
                      color: palette.primary,
                      fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
                    }}
                  >
                    {DEMO_TICKET_CODE}
                  </Text>
                </View>
              </View>

              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity
                  style={[globalStyles.clayButtonSecondary, { flex: 1 }]}
                  onPress={lock}
                >
                  <Text style={globalStyles.secondaryButtonText}>Kunci</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[globalStyles.clayButtonPrimary, { flex: 1 }]}
                  onPress={() => router.back()}
                >
                  <Text style={globalStyles.primaryButtonText}>Tutup Tiket</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </ScreenContainer>
    </View>
  );
}
