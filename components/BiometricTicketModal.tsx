import React, { useEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useBiometricTicketAuth } from '../hooks/useBiometricTicketAuth';
import { globalStyles, palette } from '../styles';
import { formatTanggalWaktu } from '../utils/helpers';
import { LicensePlateBadge } from './LicensePlateBadge';

export interface BiometricTicketInfo {
  ticketCode: string;
  plateNumber: string;
  vehicleLabel?: string | null;
  areaName: string;
  checkedInAtLabel: string;
  statusLabel?: string;
}

interface BiometricTicketModalProps {
  visible: boolean;
  ticket: BiometricTicketInfo | null;
  onClose: () => void;
}

function buildBarcodeBars(code: string): number[] {
  const widths: number[] = [];
  const source = code || 'PKN-000000';
  for (let i = 0; i < 34; i += 1) {
    const charCode = source.charCodeAt(i % source.length);
    const barWidth = ((charCode + i * 7) % 3) + 1;
    widths.push(barWidth);
  }
  return widths;
}

/**
 * Biometric-protected exit ticket modal requiring fingerprint/FaceID verification
 * via expo-local-authentication before revealing the exit gate barcode.
 */
export function BiometricTicketModal({
  visible,
  ticket,
  onClose,
}: BiometricTicketModalProps) {
  const {
    isHardwareAvailable,
    isEnrolled,
    biometricLabel,
    isAuthenticated,
    isAuthenticating,
    verifiedAt,
    error,
    authenticate,
    simulateWebAuth,
    lock,
  } = useBiometricTicketAuth();

  // Always lock again whenever modal closes or switches ticket
  useEffect(() => {
    lock();
  }, [visible, ticket?.ticketCode, lock]);

  const barcodeBars = useMemo(
    () => buildBarcodeBars(ticket?.ticketCode ?? 'PKN-000000'),
    [ticket?.ticketCode]
  );

  const handleClose = () => {
    lock();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(24, 32, 30, 0.62)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 20,
        }}
      >
        <View
          style={[
            globalStyles.clayCard,
            {
              width: '100%',
              maxWidth: 400,
              padding: 22,
              alignItems: 'center',
            },
          ]}
        >
          <View
            style={{
              width: 52,
              height: 52,
              borderRadius: 16,
              backgroundColor: isAuthenticated ? palette.primary : palette.accentSoft,
              borderWidth: 1,
              borderColor: isAuthenticated ? palette.primary : palette.accentBorder,
              borderBottomWidth: 3,
              borderBottomColor: isAuthenticated
                ? palette.clayPrimaryBottom
                : palette.clayAccentBottom,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 12,
            }}
          >
            <Ionicons
              name={isAuthenticated ? 'qr-code' : 'finger-print'}
              size={26}
              color={isAuthenticated ? '#FFFFFF' : palette.warning}
            />
          </View>

          <Text style={[globalStyles.title, { fontSize: 18, textAlign: 'center' }]}>
            {isAuthenticated ? 'E-TIKET KELUAR TERBUKA' : 'VERIFIKASI TIKET KELUAR'}
          </Text>
          <Text style={[globalStyles.subtitle, { textAlign: 'center', marginTop: 4 }]}>
            {isAuthenticated
              ? 'Tunjukkan barcode ini pada pemindai gerbang keluar UMM'
              : 'Verifikasi sidik jari diperlukan sebelum barcode ditampilkan'}
          </Text>

          {!isAuthenticated ? (
            <View style={{ width: '100%', marginTop: 16, gap: 12 }}>
              <View style={[globalStyles.clayWell, { gap: 6 }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 11.5, color: palette.inkMuted }}>Nomor Tiket</Text>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: palette.ink }}>
                    {ticket?.ticketCode ? `${ticket.ticketCode.slice(0, 4)}••••••` : 'PKN-••••••'}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 11.5, color: palette.inkMuted }}>Plat Kendaraan</Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: palette.ink }}>
                    {ticket?.plateNumber || '-'}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 11.5, color: palette.inkMuted }}>Sensor Perangkat</Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: palette.primary }}>
                    {Platform.OS === 'web'
                      ? 'Browser Web'
                      : isHardwareAvailable && isEnrolled
                        ? `${biometricLabel} Siap`
                        : 'Perlu Cek Perangkat'}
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
                activeOpacity={0.85}
              >
                {isAuthenticating ? (
                  <>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text style={globalStyles.primaryButtonText}>Memverifikasi...</Text>
                  </>
                ) : (
                  <>
                    <Ionicons name="finger-print-outline" size={18} color="#FFFFFF" />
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
                  activeOpacity={0.85}
                >
                  <Ionicons name="shield-checkmark-outline" size={16} color={palette.primary} />
                  <Text style={globalStyles.secondaryButtonText}>
                    Simulasi Verifikasi (Mode Web)
                  </Text>
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity
                onPress={handleClose}
                style={{ alignItems: 'center', paddingVertical: 8 }}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: palette.inkMuted }}>
                  Batal
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ width: '100%', marginTop: 16, gap: 12 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  backgroundColor: palette.successSoft,
                  borderWidth: 1,
                  borderColor: palette.successBorder,
                  borderRadius: 999,
                  paddingVertical: 5,
                  paddingHorizontal: 12,
                  alignSelf: 'center',
                }}
              >
                <Ionicons name="shield-checkmark" size={14} color={palette.success} />
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: palette.success }}>
                  Identitas Terverifikasi
                  {verifiedAt ? ` • ${formatTanggalWaktu(new Date(verifiedAt))}` : ''}
                </Text>
              </View>

              <View
                style={[
                  globalStyles.clayWell,
                  {
                    backgroundColor: palette.surfaceTint,
                    alignItems: 'center',
                    gap: 8,
                    paddingVertical: 16,
                  },
                ]}
              >
                {ticket ? <LicensePlateBadge plateNumber={ticket.plateNumber} size="lg" /> : null}
                {ticket?.vehicleLabel ? (
                  <Text style={{ fontSize: 13, fontWeight: '700', color: palette.ink }}>
                    {ticket.vehicleLabel}
                  </Text>
                ) : null}
                <Text style={{ fontSize: 12, color: palette.inkSecondary, textAlign: 'center' }}>
                  {ticket?.areaName}
                </Text>
                <Text style={{ fontSize: 11, color: palette.inkMuted }}>
                  Masuk: {ticket?.checkedInAtLabel}
                </Text>

                {/* Crisp Exit Gate Barcode */}
                <View
                  style={{
                    marginTop: 8,
                    backgroundColor: '#FFFFFF',
                    borderWidth: 1,
                    borderColor: palette.border,
                    borderRadius: 10,
                    paddingVertical: 12,
                    paddingHorizontal: 16,
                    width: '100%',
                    alignItems: 'center',
                  }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      height: 54,
                      gap: 2,
                    }}
                  >
                    {barcodeBars.map((barW, idx) => (
                      <View
                        key={idx}
                        style={{
                          width: barW * 1.8,
                          height: idx % 5 === 0 ? 54 : 46,
                          backgroundColor: '#18201E',
                          borderRadius: 1,
                        }}
                      />
                    ))}
                  </View>
                  <Text
                    style={{
                      marginTop: 8,
                      fontSize: 13,
                      fontWeight: '800',
                      letterSpacing: 2,
                      color: palette.ink,
                      fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
                    }}
                  >
                    {ticket?.ticketCode}
                  </Text>
                </View>
              </View>

              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity
                  style={[globalStyles.clayButtonSecondary, { flex: 1 }]}
                  onPress={lock}
                  activeOpacity={0.85}
                >
                  <Ionicons name="lock-closed-outline" size={15} color={palette.primary} />
                  <Text style={globalStyles.secondaryButtonText}>Kunci Lagi</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[globalStyles.clayButtonPrimary, { flex: 1 }]}
                  onPress={handleClose}
                  activeOpacity={0.85}
                >
                  <Text style={globalStyles.primaryButtonText}>Tutup</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
