import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';

import { useNotifications } from '../context/NotificationContext';
import { globalStyles, palette } from '../styles';
import type { ParkinNotificationPayload } from '../types/notification';

interface PayloadPreset {
  id: string;
  label: string;
  title: string;
  body: string;
  data: ParkinNotificationPayload;
}

const PAYLOAD_PRESETS: PayloadPreset[] = [
  {
    id: 'area-gkb',
    label: 'Detail Parkir GKB',
    title: 'Update Slot Parkir GKB',
    body: 'Tersedia beberapa slot baru di Parkir Gedung Kuliah Bersama.',
    data: {
      screen: '/area/area-2',
      areaId: 'area-2',
      category: 'occupancy',
    },
  },
  {
    id: 'tab-checkin',
    label: 'Tab Check-In',
    title: 'Pengingat Check-In PARKIN',
    body: 'Buka tab Check-In untuk mencatat parkir kendaraan Anda di kampus.',
    data: {
      screen: '/(tabs)/checkin',
      category: 'reminder',
    },
  },
  {
    id: 'modal-ticket',
    label: 'Modal E-Tiket',
    title: 'E-Tiket Keluar Siap Dipindai',
    body: 'Ketuk untuk memverifikasi sidik jari dan menampilkan barcode tiket.',
    data: {
      screen: '/modal/ticket',
      category: 'ticket',
    },
  },
];

function getStatusStyle(status: string) {
  switch (status) {
    case 'granted':
      return {
        label: 'Terdaftar',
        bg: palette.successSoft,
        border: palette.successBorder,
        text: palette.success,
      };
    case 'denied':
    case 'error':
      return {
        label: status === 'denied' ? 'Izin Ditolak' : 'Gagal',
        bg: palette.dangerSoft,
        border: palette.dangerBorder,
        text: palette.danger,
      };
    case 'simulator':
    case 'web':
      return {
        label: status === 'simulator' ? 'Emulator' : 'Mode Web',
        bg: palette.warningSoft,
        border: palette.warningBorder,
        text: palette.warning,
      };
    default:
      return {
        label: 'Belum Terdaftar',
        bg: palette.surfaceMuted,
        border: palette.border,
        text: palette.inkSecondary,
      };
  }
}

function getLifecycleLabel(lifecycle: string): string {
  if (lifecycle === 'foreground') return 'Foreground';
  if (lifecycle === 'background_tap') return 'Ketuk Background';
  return 'Cold Start';
}

function notify(title: string, message: string) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.alert(`${title}\n\n${message}`);
    }
    return;
  }
  Alert.alert(title, message);
}

/**
 * Claymorphism card for Expo Push Token registration (FCM v1), clipboard copy,
 * PARKIN routing payload presets, test push dispatch, and receiver event logs.
 */
export function RemotePushCard() {
  const {
    registration,
    isRegistering,
    isBusy,
    logs,
    lastRoute,
    registerPushToken,
    sendRemotePushTest,
    clearLogs,
  } = useNotifications();

  const [selectedPresetId, setSelectedPresetId] = useState<string>(PAYLOAD_PRESETS[0].id);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const activePreset =
    PAYLOAD_PRESETS.find((preset) => preset.id === selectedPresetId) ?? PAYLOAD_PRESETS[0];
  const payloadJson = JSON.stringify(activePreset.data, null, 2);
  const badge = getStatusStyle(registration.status);

  const handleCopyToken = async () => {
    if (!registration.token) return;
    await Clipboard.setStringAsync(registration.token);
    setFeedback({ ok: true, text: 'ExponentPushToken berhasil disalin ke clipboard.' });
  };

  const handleCopyPayload = async () => {
    await Clipboard.setStringAsync(payloadJson);
    setFeedback({
      ok: true,
      text: 'JSON payload disalin. Tempel di https://expo.dev/notifications untuk uji push.',
    });
  };

  const handleSendTestPush = async () => {
    if (!registration.token) {
      notify('Token Belum Tersedia', 'Ambil ExponentPushToken dari perangkat fisik terlebih dahulu.');
      return;
    }

    setFeedback(null);
    const result = await sendRemotePushTest({
      to: registration.token,
      title: activePreset.title,
      body: activePreset.body,
      data: activePreset.data,
    });

    setFeedback({
      ok: result.ok,
      text: result.ticketId ? `${result.message} (Tiket: ${result.ticketId})` : result.message,
    });
  };

  return (
    <View style={{ gap: 14 }}>
      {/* Token Registration Card */}
      <View style={globalStyles.clayCard}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              backgroundColor: palette.accentSoft,
              borderWidth: 1,
              borderColor: palette.accentBorder,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="cloud-outline" size={19} color={palette.warning} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={globalStyles.title}>Push Jarak Jauh (FCM v1)</Text>
            <Text style={globalStyles.subtitle}>
              Pendaftaran ExponentPushToken &amp; pengujian pengiriman Expo Push API
            </Text>
          </View>
          <View
            style={{
              backgroundColor: badge.bg,
              borderColor: badge.border,
              borderWidth: 1,
              borderRadius: 999,
              paddingHorizontal: 9,
              paddingVertical: 3,
            }}
          >
            <Text style={{ fontSize: 10.5, fontWeight: '700', color: badge.text }}>
              {badge.label}
            </Text>
          </View>
        </View>

        <View style={[globalStyles.clayWell, { gap: 6, marginBottom: 12 }]}>
          <Text style={{ fontSize: 12, color: palette.inkSecondary, lineHeight: 17 }}>
            {registration.message}
          </Text>
          <Text style={{ fontSize: 11, color: palette.inkMuted }}>
            EAS Project ID: {registration.projectId ?? 'Belum dikonfigurasi (jalankan eas init)'}
          </Text>
        </View>

        {registration.token ? (
          <View style={[globalStyles.clayWell, { gap: 8, marginBottom: 12 }]}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: palette.inkSecondary }}>
              ExponentPushToken Perangkat
            </Text>
            <Text
              selectable
              style={{
                fontSize: 11.5,
                color: palette.ink,
                fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
              }}
            >
              {registration.token}
            </Text>
            <TouchableOpacity
              style={globalStyles.clayButtonSecondary}
              onPress={() => {
                void handleCopyToken();
              }}
            >
              <Ionicons name="copy-outline" size={15} color={palette.primary} />
              <Text style={globalStyles.secondaryButtonText}>Salin Token</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <TouchableOpacity
          style={[globalStyles.clayButtonPrimary, isRegistering && { opacity: 0.7 }]}
          onPress={() => {
            setFeedback(null);
            void registerPushToken();
          }}
          disabled={isRegistering}
        >
          {isRegistering ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="key-outline" size={16} color="#FFFFFF" />
          )}
          <Text style={globalStyles.primaryButtonText}>
            {registration.token ? 'Perbarui Push Token' : 'Ambil Push Token'}
          </Text>
        </TouchableOpacity>

        {/* Payload Preset & Tester */}
        <View
          style={{
            marginTop: 14,
            paddingTop: 14,
            borderTopWidth: 1,
            borderTopColor: palette.border,
            gap: 10,
          }}
        >
          <Text style={{ fontSize: 12.5, fontWeight: '800', color: palette.ink }}>
            Preset Payload Perutean Dalam Aplikasi
          </Text>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {PAYLOAD_PRESETS.map((preset) => {
              const active = preset.id === activePreset.id;
              return (
                <TouchableOpacity
                  key={preset.id}
                  onPress={() => setSelectedPresetId(preset.id)}
                  style={{
                    paddingHorizontal: 11,
                    paddingVertical: 6,
                    borderRadius: 999,
                    backgroundColor: active ? palette.primary : palette.surfaceTint,
                    borderWidth: 1,
                    borderColor: active ? palette.primary : palette.border,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: '700',
                      color: active ? '#FFFFFF' : palette.inkSecondary,
                    }}
                  >
                    {preset.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={globalStyles.clayWell}>
            <Text
              selectable
              style={{
                fontSize: 11,
                color: palette.ink,
                fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
                lineHeight: 16,
              }}
            >
              {payloadJson}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity
              style={[globalStyles.clayButtonSecondary, { flex: 1 }]}
              onPress={() => {
                void handleCopyPayload();
              }}
            >
              <Ionicons name="clipboard-outline" size={15} color={palette.primary} />
              <Text style={globalStyles.secondaryButtonText}>Salin JSON</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                globalStyles.clayButtonPrimary,
                { flex: 1 },
                (!registration.token || isBusy) && { opacity: 0.6 },
              ]}
              onPress={() => {
                void handleSendTestPush();
              }}
              disabled={!registration.token || isBusy}
            >
              <Ionicons name="send-outline" size={15} color="#FFFFFF" />
              <Text style={globalStyles.primaryButtonText}>Kirim Uji Push</Text>
            </TouchableOpacity>
          </View>

          {feedback ? (
            <View
              style={{
                backgroundColor: feedback.ok ? palette.successSoft : palette.dangerSoft,
                borderColor: feedback.ok ? palette.successBorder : palette.dangerBorder,
                borderWidth: 1,
                borderRadius: 10,
                padding: 10,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: feedback.ok ? palette.success : palette.danger,
                }}
              >
                {feedback.text}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Receiver & Routing Log Card */}
      <View style={globalStyles.clayCard}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 10,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={globalStyles.title}>Log Penerima &amp; Perutean</Text>
            <Text style={globalStyles.subtitle}>
              {lastRoute ? `Rute terakhir dibuka: ${lastRoute}` : 'Menangkap foreground, ketuk background & cold-start'}
            </Text>
          </View>
          {logs.length > 0 ? (
            <TouchableOpacity onPress={clearLogs}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: palette.danger }}>
                Bersihkan
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {logs.length === 0 ? (
          <View style={[globalStyles.clayWell, { alignItems: 'center', paddingVertical: 14 }]}>
            <Text style={{ fontSize: 12, color: palette.inkMuted, textAlign: 'center' }}>
              Belum ada notifikasi yang diterima pada sesi ini.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            {logs.map((entry) => (
              <View key={entry.id} style={[globalStyles.clayWell, { gap: 4 }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: palette.primary }}>
                    {getLifecycleLabel(entry.lifecycle)}
                  </Text>
                  <Text style={{ fontSize: 10.5, color: palette.inkMuted }}>{entry.timestamp}</Text>
                </View>
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: palette.ink }}>
                  {entry.title}
                </Text>
                {entry.body ? (
                  <Text style={{ fontSize: 11.5, color: palette.inkSecondary }}>{entry.body}</Text>
                ) : null}
                <Text style={{ fontSize: 11, color: palette.inkMuted }}>
                  Tujuan rute: {entry.targetRoute}
                </Text>
                <Text
                  selectable
                  style={{
                    fontSize: 10.5,
                    color: palette.inkSecondary,
                    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
                  }}
                >
                  {entry.payloadJson}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}
