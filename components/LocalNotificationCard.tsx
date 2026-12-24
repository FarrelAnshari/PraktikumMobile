import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useNotifications } from '../context/NotificationContext';
import { globalStyles, palette } from '../styles';

function showFeedback(title: string, message: string) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.alert(`${title}\n\n${message}`);
    }
    return;
  }
  Alert.alert(title, message);
}

/**
 * Claymorphism card for testing instant, 5-second delayed, and daily scheduled
 * local notifications, plus cancelling specific or all pending reminders.
 */
export function LocalNotificationCard() {
  const {
    scheduledReminders,
    isBusy,
    triggerInstantAlert,
    triggerDelayedReminder,
    triggerDailyReminder,
    cancelReminder,
    clearAllReminders,
  } = useNotifications();

  const [hourText, setHourText] = useState('07');
  const [minuteText, setMinuteText] = useState('30');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleInstant = async () => {
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const id = await triggerInstantAlert({
        title: 'Slot Parkir GKB Tersedia',
        body: 'Ketuk notifikasi ini untuk membuka detail area Parkir Gedung Kuliah Bersama.',
        data: {
          screen: '/area/area-2',
          areaId: 'area-2',
          category: 'occupancy',
        },
      });
      setStatusMessage(`Notifikasi instan terkirim (ID: ${id.slice(0, 10)}...).`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengirim notifikasi instan.';
      setErrorMessage(msg);
      showFeedback('Notifikasi Gagal', msg);
    }
  };

  const handleDelayed = async () => {
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const id = await triggerDelayedReminder({
        seconds: 5,
        title: 'Pengingat Check-Out PARKIN',
        body: 'Jangan lupa selesaikan Check-Out agar slot kampus kembali tersedia.',
        data: {
          screen: '/(tabs)/checkin',
          category: 'reminder',
        },
      });
      setStatusMessage(`Pengingat 5 detik dijadwalkan (ID: ${id.slice(0, 10)}...).`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menjadwalkan pengingat 5 detik.';
      setErrorMessage(msg);
      showFeedback('Penjadwalan Gagal', msg);
    }
  };

  const handleDaily = async () => {
    setStatusMessage(null);
    setErrorMessage(null);

    const parsedHour = Number.parseInt(hourText, 10);
    const parsedMinute = Number.parseInt(minuteText, 10);

    if (
      Number.isNaN(parsedHour) ||
      parsedHour < 0 ||
      parsedHour > 23 ||
      Number.isNaN(parsedMinute) ||
      parsedMinute < 0 ||
      parsedMinute > 59
    ) {
      setErrorMessage('Masukkan jam (0-23) dan menit (0-59) yang valid.');
      return;
    }

    try {
      const id = await triggerDailyReminder({
        hour: parsedHour,
        minute: parsedMinute,
        title: 'Cek Okupansi Parkir UMM',
        body: 'Lihat kantong parkir paling longgar sebelum berangkat ke kampus.',
        data: {
          screen: '/(tabs)',
          category: 'reminder',
        },
      });
      const hh = String(parsedHour).padStart(2, '0');
      const mm = String(parsedMinute).padStart(2, '0');
      setStatusMessage(`Pengingat harian pukul ${hh}:${mm} aktif (ID: ${id.slice(0, 10)}...).`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menjadwalkan pengingat harian.';
      setErrorMessage(msg);
      showFeedback('Penjadwalan Gagal', msg);
    }
  };

  const handleCancelOne = async (id: string) => {
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      await cancelReminder(id);
      setStatusMessage(`Pengingat ID ${id.slice(0, 10)}... berhasil dibatalkan.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal membatalkan pengingat.');
    }
  };

  const handleClearAll = async () => {
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      await clearAllReminders();
      setStatusMessage('Semua pengingat terjadwal dan notifikasi di baki telah dibersihkan.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal membersihkan pengingat.');
    }
  };

  return (
    <View style={[globalStyles.clayCard, { marginBottom: 14 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <View
          style={{
            width: 38,
            height: 38,
            borderRadius: 12,
            backgroundColor: palette.primarySoft,
            borderWidth: 1,
            borderColor: palette.primaryBorder,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="notifications" size={19} color={palette.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={globalStyles.title}>Notifikasi Lokal &amp; Terjadwal</Text>
          <Text style={globalStyles.subtitle}>
            Uji peringatan instan, tunda 5 detik, dan pengingat harian parkir UMM
          </Text>
        </View>
      </View>

      {errorMessage ? (
        <View
          style={{
            backgroundColor: palette.dangerSoft,
            borderColor: palette.dangerBorder,
            borderWidth: 1,
            borderRadius: 10,
            padding: 10,
            marginBottom: 10,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: '600', color: palette.danger }}>
            {errorMessage}
          </Text>
        </View>
      ) : null}

      {statusMessage ? (
        <View
          style={{
            backgroundColor: palette.successSoft,
            borderColor: palette.successBorder,
            borderWidth: 1,
            borderRadius: 10,
            padding: 10,
            marginBottom: 10,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: '600', color: palette.success }}>
            {statusMessage}
          </Text>
        </View>
      ) : null}

      <View style={{ gap: 8, marginBottom: 12 }}>
        <TouchableOpacity
          style={[globalStyles.clayButtonPrimary, isBusy && { opacity: 0.7 }]}
          onPress={() => {
            void handleInstant();
          }}
          disabled={isBusy}
        >
          {isBusy ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="flash-outline" size={16} color="#FFFFFF" />
          )}
          <Text style={globalStyles.primaryButtonText}>Kirim Notifikasi Instan</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[globalStyles.clayButtonSecondary, isBusy && { opacity: 0.7 }]}
          onPress={() => {
            void handleDelayed();
          }}
          disabled={isBusy}
        >
          <Ionicons name="timer-outline" size={16} color={palette.primary} />
          <Text style={globalStyles.secondaryButtonText}>Jadwalkan Pengingat 5 Detik</Text>
        </TouchableOpacity>
      </View>

      <View style={[globalStyles.clayWell, { gap: 10, marginBottom: 12 }]}>
        <Text style={{ fontSize: 12.5, fontWeight: '800', color: palette.ink }}>
          Pengingat Harian (DAILY)
        </Text>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, fontWeight: '600', color: palette.inkMuted, marginBottom: 4 }}>
              Jam (00-23)
            </Text>
            <TextInput
              style={globalStyles.input}
              value={hourText}
              onChangeText={(t) => setHourText(t.replace(/[^0-9]/g, '').slice(0, 2))}
              keyboardType="number-pad"
              placeholder="07"
              placeholderTextColor={palette.inkMuted}
              maxLength={2}
            />
          </View>
          <Text style={{ fontSize: 18, fontWeight: '800', color: palette.inkMuted, marginTop: 16 }}>
            :
          </Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, fontWeight: '600', color: palette.inkMuted, marginBottom: 4 }}>
              Menit (00-59)
            </Text>
            <TextInput
              style={globalStyles.input}
              value={minuteText}
              onChangeText={(t) => setMinuteText(t.replace(/[^0-9]/g, '').slice(0, 2))}
              keyboardType="number-pad"
              placeholder="30"
              placeholderTextColor={palette.inkMuted}
              maxLength={2}
            />
          </View>
        </View>
        <TouchableOpacity
          style={[globalStyles.clayButtonSecondary, isBusy && { opacity: 0.7 }]}
          onPress={() => {
            void handleDaily();
          }}
          disabled={isBusy}
        >
          <Ionicons name="alarm-outline" size={16} color={palette.primary} />
          <Text style={globalStyles.secondaryButtonText}>Jadwalkan Pengingat Harian</Text>
        </TouchableOpacity>
      </View>

      <View style={{ gap: 8 }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Text style={{ fontSize: 12.5, fontWeight: '800', color: palette.ink }}>
            Pengingat Aktif ({scheduledReminders.length})
          </Text>
          {scheduledReminders.length > 0 ? (
            <TouchableOpacity
              onPress={() => {
                void handleClearAll();
              }}
              disabled={isBusy}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: palette.danger }}>
                Hapus Semua
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {scheduledReminders.length === 0 ? (
          <View style={[globalStyles.clayWell, { alignItems: 'center', paddingVertical: 14 }]}>
            <Text style={{ fontSize: 12, color: palette.inkMuted }}>
              Belum ada notifikasi terjadwal yang menunggu.
            </Text>
          </View>
        ) : (
          scheduledReminders.map((item) => (
            <View
              key={item.id}
              style={[
                globalStyles.clayWell,
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: palette.ink }}>
                  {item.title}
                </Text>
                <Text style={{ fontSize: 11.5, color: palette.inkSecondary, marginTop: 1 }}>
                  {item.triggerLabel}
                  {item.screen ? ` • ${item.screen}` : ''}
                </Text>
                <Text
                  style={{ fontSize: 10.5, color: palette.inkMuted, marginTop: 2 }}
                  numberOfLines={1}
                >
                  ID: {item.id}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  void handleCancelOne(item.id);
                }}
                disabled={isBusy}
                style={{
                  backgroundColor: palette.dangerSoft,
                  borderColor: palette.dangerBorder,
                  borderWidth: 1,
                  borderRadius: 8,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                }}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: palette.danger }}>
                  Batalkan
                </Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>
    </View>
  );
}
