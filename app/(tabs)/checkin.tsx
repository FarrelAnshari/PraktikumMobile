import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import {
  BiometricTicketModal,
  type BiometricTicketInfo,
} from '../../components/BiometricTicketModal';
import { CampusLocationCard } from '../../components/CampusLocationCard';
import { LicensePlateBadge } from '../../components/LicensePlateBadge';
import { ParkingCameraCard } from '../../components/ParkingCameraCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { INITIAL_PARKING_AREAS } from '../../data/parkingAreas';
import { useCampusLocation } from '../../hooks/useCampusLocation';
import { useParkingCamera } from '../../hooks/useParkingCamera';
import {
  checkoutParkingTicket,
  createParkingTicket,
  deleteParkingTicket,
  fetchParkingTickets,
  fetchUserVehicles,
} from '../../services/supabaseParkingService';
import { globalStyles, palette } from '../../styles';
import type { ParkingTicket, TicketStatus, UserVehicle, VehicleType } from '../../types/database';
import { computeDynamicParkingAreas, formatTanggalWaktu } from '../../utils/helpers';

export default function CheckInTabScreen() {
  const { user } = useAuth();
  const { triggerDelayedReminder, cancelReminder } = useNotifications();
  const params = useLocalSearchParams<{ plate?: string; type?: string; label?: string }>();
  const { width } = useWindowDimensions();
  const isWide = width >= 920;

  const locationState = useCampusLocation();
  const cameraState = useParkingCamera();

  const [activeTab, setActiveTab] = useState<'baru' | 'riwayat'>('baru');
  const [plateNumber, setPlateNumber] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleType>('Motor');
  const [vehicleLabel, setVehicleLabel] = useState('');
  const [selectedAreaId, setSelectedAreaId] = useState('area-2');

  const [tickets, setTickets] = useState<ParkingTicket[]>([]);
  const [ticketReminderIds, setTicketReminderIds] = useState<Record<string, string>>({});
  const [myVehicles, setMyVehicles] = useState<UserVehicle[]>([]);
  const [statusFilter, setStatusFilter] = useState<'Semua' | TicketStatus>('Semua');
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isScanningPlate, setIsScanningPlate] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeTicketModal, setActiveTicketModal] = useState<ParkingTicket | null>(null);

  const dynamicAreas = useMemo(
    () => computeDynamicParkingAreas(INITIAL_PARKING_AREAS, tickets),
    [tickets]
  );

  const availableAreas = useMemo(
    () =>
      dynamicAreas.filter(
        (a) => a.tipeKendaraan === vehicleType && a.slotTerisi < a.kapasitasTotal
      ),
    [dynamicAreas, vehicleType]
  );

  // Apply prefill when navigated from Garasi Saya ("Check-In Cepat")
  useEffect(() => {
    if (params.plate) {
      setPlateNumber(params.plate.toUpperCase());
    }
    if (params.type === 'Motor' || params.type === 'Mobil') {
      setVehicleType(params.type);
    }
    if (params.label) {
      setVehicleLabel(params.label);
    }
    if (params.plate) {
      setActiveTab('baru');
    }
  }, [params.plate, params.type, params.label]);

  // Keep selectedAreaId synchronized with the active vehicleType
  useEffect(() => {
    const valid = availableAreas.some((a) => a.id === selectedAreaId);
    if (!valid && availableAreas.length > 0) {
      setSelectedAreaId(availableAreas[0].id);
    }
  }, [vehicleType, availableAreas, selectedAreaId]);

  const loadCloudData = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setIsLoadingData(true);
    }
    setErrorMessage(null);
    try {
      const [ticketsRes, vehiclesRes] = await Promise.all([
        fetchParkingTickets(),
        fetchUserVehicles(),
      ]);
      setTickets(ticketsRes);
      setMyVehicles(vehiclesRes);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal memuat riwayat tiket dari Supabase.'
      );
    } finally {
      setIsLoadingData(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadCloudData(tickets.length === 0);
    }, [loadCloudData, tickets.length])
  );

  const handleRefresh = () => {
    setIsRefreshing(true);
    void loadCloudData(false);
  };

  const handleSelectSavedVehicle = (v: UserVehicle) => {
    setPlateNumber(v.plate_number);
    setVehicleType(v.vehicle_type);
    setVehicleLabel(`${v.brand} ${v.model}`);
  };

  const handleSimulatePlateScan = () => {
    if (isScanningPlate) return;
    setIsScanningPlate(true);
    setTimeout(() => {
      const samplePlates =
        vehicleType === 'Motor'
          ? ['N 4128 AAQ', 'B 6742 SKP', 'AG 3319 RKL', 'L 5521 ZP']
          : ['N 1408 ABG', 'B 1829 KPR', 'L 1142 DAF', 'D 1705 VBT'];
      const picked = samplePlates[Math.floor(Math.random() * samplePlates.length)];
      setPlateNumber(picked);
      setIsScanningPlate(false);
    }, 650);
  };

  const handleSubmitCheckIn = async () => {
    if (isSubmitting) return;
    if (!locationState.isWithinCampus) {
      Alert.alert(
        'Validasi Lokasi Diperlukan',
        'Silakan verifikasi lokasi GPS Anda di area Kampus UMM terlebih dahulu sebelum Check-In.'
      );
      return;
    }

    const cleanPlate = plateNumber.trim().toUpperCase();

    if (!cleanPlate) {
      Alert.alert('Perhatian', 'Masukkan nomor plat kendaraan terlebih dahulu.');
      return;
    }

    if (!user?.id) {
      setErrorMessage('Sesi pengguna tidak ditemukan. Silakan masuk ulang.');
      return;
    }

    const targetArea = availableAreas.find((a) => a.id === selectedAreaId);
    if (!targetArea) {
      Alert.alert('Perhatian', 'Pilih kantong parkir yang tersedia.');
      return;
    }

    const optimisticId = `temp-${Date.now()}`;
    const optimisticTicket: ParkingTicket = {
      id: optimisticId,
      user_id: user.id,
      ticket_code: `PKN-${Date.now().toString().slice(-6)}`,
      plate_number: cleanPlate,
      vehicle_type: vehicleType,
      vehicle_label: vehicleLabel.trim() || null,
      area_id: targetArea.id,
      area_name: targetArea.namaArea,
      status: 'Aktif',
      checked_in_at: new Date().toISOString(),
      checked_out_at: null,
      created_at: new Date().toISOString(),
    };

    setErrorMessage(null);
    setIsSubmitting(true);
    setTickets((prev) => [optimisticTicket, ...prev]);

    try {
      const created = await createParkingTicket(user.id, {
        plate_number: cleanPlate,
        vehicle_type: vehicleType,
        vehicle_label: vehicleLabel.trim() || null,
        area_id: targetArea.id,
        area_name: targetArea.namaArea,
      });

      setTickets((prev) => prev.map((t) => (t.id === optimisticId ? created : t)));
      setActiveTicketModal(created);
      setPlateNumber('');
      setVehicleLabel('');

      void triggerDelayedReminder({
        seconds: 10,
        title: `Pengingat Parkir ${cleanPlate}`,
        body: `Kendaraan Anda tercatat di ${targetArea.namaArea}. Ketuk untuk membuka E-Tiket.`,
        data: {
          screen: '/modal/ticket',
          ticketCode: created.ticket_code,
          plateNumber: created.plate_number,
          category: 'ticket',
        },
      })
        .then((reminderId) => {
          setTicketReminderIds((prev) => ({ ...prev, [created.id]: reminderId }));
        })
        .catch(() => {
          // Abaikan bila izin notifikasi belum diberikan atau berjalan di mode web
        });

      if (!isWide) {
        setActiveTab('riwayat');
      }
    } catch (err) {
      setTickets((prev) => prev.filter((t) => t.id !== optimisticId));
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menerbitkan tiket ke Supabase.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const executeCheckout = async (ticket: ParkingTicket) => {
    const previous = tickets;
    setErrorMessage(null);
    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticket.id
          ? { ...t, status: 'Selesai', checked_out_at: new Date().toISOString() }
          : t
      )
    );

    try {
      const updated = await checkoutParkingTicket(ticket.id);
      setTickets((prev) => prev.map((t) => (t.id === ticket.id ? updated : t)));

      const reminderId = ticketReminderIds[ticket.id];
      if (reminderId) {
        void cancelReminder(reminderId).catch(() => {
          // Abaikan bila pengingat sudah terpicu atau terhapus
        });
        setTicketReminderIds((prev) => {
          const next = { ...prev };
          delete next[ticket.id];
          return next;
        });
      }
    } catch (err) {
      setTickets(previous);
      setErrorMessage(err instanceof Error ? err.message : 'Gagal memperbarui status checkout.');
    }
  };

  const handleCheckoutTicket = (ticket: ParkingTicket) => {
    const msg = `Kendaraan ${ticket.plate_number} keluar dari ${ticket.area_name}. Tandai tiket selesai?`;
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || window.confirm(msg)) {
        void executeCheckout(ticket);
      }
      return;
    }

    Alert.alert('Konfirmasi Checkout', msg, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Checkout',
        onPress: () => {
          void executeCheckout(ticket);
        },
      },
    ]);
  };

  const executeDeleteTicket = async (ticket: ParkingTicket) => {
    const previous = tickets;
    setErrorMessage(null);
    setTickets((prev) => prev.filter((t) => t.id !== ticket.id));

    try {
      await deleteParkingTicket(ticket.id);
    } catch (err) {
      setTickets(previous);
      setErrorMessage(err instanceof Error ? err.message : 'Gagal menghapus riwayat tiket.');
    }
  };

  const handleDeleteTicket = (ticket: ParkingTicket) => {
    const msg = `Hapus permanen riwayat tiket ${ticket.ticket_code} (${ticket.plate_number})?`;
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || window.confirm(msg)) {
        void executeDeleteTicket(ticket);
      }
      return;
    }

    Alert.alert('Hapus Tiket', msg, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: () => {
          void executeDeleteTicket(ticket);
        },
      },
    ]);
  };

  const filteredTickets = tickets.filter((t) =>
    statusFilter === 'Semua' ? true : t.status === statusFilter
  );

  const canSubmitCheckIn = locationState.isWithinCampus && !isSubmitting;

  const renderCheckInForm = () => (
    <View style={{ gap: 14 }}>
      <CampusLocationCard locationState={locationState} />

      <View style={globalStyles.clayCard}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 14,
          paddingBottom: 12,
          borderBottomWidth: 1,
          borderBottomColor: palette.border,
        }}
      >
        <View>
          <Text style={globalStyles.title}>Gerbang Check-In Kendaraan</Text>
          <Text style={globalStyles.subtitle}>Terhubung langsung ke Supabase (RLS)</Text>
        </View>
        <TouchableOpacity
          onPress={handleSimulatePlateScan}
          disabled={isScanningPlate}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            backgroundColor: palette.accentSoft,
            borderWidth: 1,
            borderColor: palette.accentBorder,
            paddingHorizontal: 10,
            paddingVertical: 7,
            borderRadius: 8,
          }}
        >
          <Ionicons name="scan-outline" size={14} color={palette.warning} />
          <Text style={{ fontSize: 11.5, fontWeight: '700', color: palette.warning }}>
            {isScanningPlate ? 'Membaca...' : 'Simulasi Scan Plat'}
          </Text>
        </TouchableOpacity>
      </View>

      {myVehicles.length > 0 ? (
        <View style={{ marginBottom: 14 }}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: palette.inkSecondary, marginBottom: 6 }}>
            Pilih Cepat dari Garasi Saya
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {myVehicles.map((v) => {
              const active = plateNumber.toUpperCase() === v.plate_number.toUpperCase();
              return (
                <TouchableOpacity
                  key={v.id}
                  onPress={() => handleSelectSavedVehicle(v)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 10,
                    marginRight: 8,
                    borderWidth: 1.5,
                    borderColor: active ? palette.primary : palette.border,
                    backgroundColor: active ? palette.primarySoft : palette.surfaceTint,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: palette.ink }}>
                    {v.plate_number}
                  </Text>
                  <Text style={{ fontSize: 11, color: palette.inkMuted }}>
                    {v.brand} {v.model}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 6,
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: '700', color: palette.inkSecondary }}>
          Nomor Plat Kendaraan
        </Text>
        {plateNumber.trim().length > 0 ? (
          <LicensePlateBadge plateNumber={plateNumber} size="sm" />
        ) : null}
      </View>
      <TextInput
        style={[globalStyles.input, { marginBottom: 12 }]}
        placeholder="Contoh: N 4128 AAQ"
        placeholderTextColor={palette.inkMuted}
        value={plateNumber}
        onChangeText={(v) => setPlateNumber(v.toUpperCase())}
        autoCapitalize="characters"
        editable={!isSubmitting}
      />

      <Text style={{ fontSize: 12, fontWeight: '700', color: palette.inkSecondary, marginBottom: 6 }}>
        Model / Keterangan (Opsional)
      </Text>
      <TextInput
        style={[globalStyles.input, { marginBottom: 12 }]}
        placeholder="Contoh: Honda Vario 160 / Toyota Avanza"
        placeholderTextColor={palette.inkMuted}
        value={vehicleLabel}
        onChangeText={setVehicleLabel}
        editable={!isSubmitting}
      />

      <Text style={{ fontSize: 12, fontWeight: '700', color: palette.inkSecondary, marginBottom: 6 }}>
        Jenis Kendaraan
      </Text>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
        {(['Motor', 'Mobil'] as const).map((t) => {
          const active = vehicleType === t;
          const activeBg = t === 'Motor' ? palette.motor : palette.mobil;
          return (
            <TouchableOpacity
              key={t}
              style={{
                flex: 1,
                flexDirection: 'row',
                gap: 6,
                paddingVertical: 10,
                borderRadius: 10,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: active ? activeBg : palette.surfaceTint,
                borderWidth: 1,
                borderColor: active ? activeBg : palette.border,
              }}
              onPress={() => setVehicleType(t)}
              disabled={isSubmitting}
            >
              <Ionicons
                name={t === 'Motor' ? 'bicycle-outline' : 'car-outline'}
                size={16}
                color={active ? '#FFFFFF' : palette.inkSecondary}
              />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '700',
                  color: active ? '#FFFFFF' : palette.inkSecondary,
                }}
              >
                {t}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={{ fontSize: 12, fontWeight: '700', color: palette.inkSecondary, marginBottom: 8 }}>
        Kantong Parkir Tersedia ({availableAreas.length})
      </Text>
      {availableAreas.map((area) => {
        const isSelected = selectedAreaId === area.id;
        const sisa = area.kapasitasTotal - area.slotTerisi;
        return (
          <TouchableOpacity
            key={area.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: 11,
              borderRadius: 10,
              borderWidth: 1.5,
              borderColor: isSelected ? palette.primary : palette.border,
              backgroundColor: isSelected ? palette.primarySoft : palette.surfaceTint,
              marginBottom: 8,
            }}
            onPress={() => setSelectedAreaId(area.id)}
            disabled={isSubmitting}
          >
            <View
              style={{
                width: 15,
                height: 15,
                borderRadius: 8,
                borderWidth: 2,
                borderColor: isSelected ? palette.primary : palette.inkMuted,
                backgroundColor: isSelected ? palette.primary : 'transparent',
                marginRight: 10,
              }}
            />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: palette.ink }}>
                {area.namaArea}
              </Text>
              <Text style={{ fontSize: 11.5, color: palette.inkMuted }}>
                Sisa {sisa} dari {area.kapasitasTotal} slot
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}

      {!locationState.isWithinCampus ? (
        <View
          style={{
            backgroundColor: palette.accentSoft,
            borderColor: palette.accentBorder,
            borderWidth: 1,
            borderRadius: 10,
            padding: 10,
            marginTop: 4,
            marginBottom: 8,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Ionicons name="lock-closed-outline" size={15} color={palette.warning} />
          <Text style={{ flex: 1, fontSize: 12, fontWeight: '600', color: palette.warning }}>
            Verifikasi lokasi GPS di area UMM terlebih dahulu untuk mengaktifkan tombol Check-In.
          </Text>
        </View>
      ) : null}

      <TouchableOpacity
        style={[
          globalStyles.clayButtonPrimary,
          { marginTop: 8 },
          !canSubmitCheckIn && {
            backgroundColor: palette.surfaceMuted,
            borderBottomColor: palette.border,
            opacity: 0.75,
          },
        ]}
        onPress={handleSubmitCheckIn}
        disabled={!canSubmitCheckIn}
      >
        {isSubmitting ? (
          <>
            <ActivityIndicator size="small" color="#FFFFFF" />
            <Text style={globalStyles.primaryButtonText}>Menyimpan Tiket...</Text>
          </>
        ) : (
          <>
            <Ionicons
              name={locationState.isWithinCampus ? 'ticket-outline' : 'lock-closed-outline'}
              size={16}
              color={locationState.isWithinCampus ? '#FFFFFF' : palette.inkMuted}
            />
            <Text
              style={[
                globalStyles.primaryButtonText,
                !locationState.isWithinCampus && { color: palette.inkMuted },
              ]}
            >
              {locationState.isWithinCampus
                ? 'Terbitkan Tiket Masuk'
                : 'Check-In Terkunci (Cek Lokasi Dulu)'}
            </Text>
          </>
        )}
      </TouchableOpacity>
      </View>

      <ParkingCameraCard cameraState={cameraState} />
    </View>
  );

  const renderTicketHistory = () => (
    <View style={globalStyles.clayCard}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 12,
        }}
      >
        <View>
          <Text style={globalStyles.title}>Riwayat Tiket Anda ({tickets.length})</Text>
          <Text style={globalStyles.subtitle}>Data pribadi terisolasi oleh RLS Supabase</Text>
        </View>
        <TouchableOpacity
          onPress={handleRefresh}
          style={{
            padding: 8,
            borderRadius: 8,
            backgroundColor: palette.surfaceTint,
            borderWidth: 1,
            borderColor: palette.border,
          }}
        >
          <Ionicons name="refresh-outline" size={16} color={palette.primary} />
        </TouchableOpacity>
      </View>

      <View style={{ flexDirection: 'row', gap: 6, marginBottom: 14 }}>
        {(['Semua', 'Aktif', 'Selesai'] as const).map((status) => {
          const active = statusFilter === status;
          return (
            <TouchableOpacity
              key={status}
              onPress={() => setStatusFilter(status)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 8,
                backgroundColor: active ? palette.primary : palette.surfaceTint,
                borderWidth: 1,
                borderColor: active ? palette.primary : palette.border,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: active ? '#FFFFFF' : palette.inkSecondary,
                }}
              >
                {status}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {isLoadingData ? (
        <View style={{ paddingVertical: 32, alignItems: 'center' }}>
          <ActivityIndicator size="large" color={palette.primary} />
          <Text style={[globalStyles.subtitle, { marginTop: 10 }]}>
            Mengambil tiket dari Supabase...
          </Text>
        </View>
      ) : filteredTickets.length === 0 ? (
        <View
          style={{
            paddingVertical: 32,
            paddingHorizontal: 16,
            alignItems: 'center',
            backgroundColor: palette.surfaceTint,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: palette.border,
          }}
        >
          <Ionicons name="ticket-outline" size={28} color={palette.inkMuted} />
          <Text style={[globalStyles.title, { fontSize: 14, marginTop: 8 }]}>
            Belum ada tiket parkir
          </Text>
          <Text style={[globalStyles.subtitle, { textAlign: 'center', marginTop: 4 }]}>
            Terbitkan tiket melalui form Check-In untuk menyimpannya ke database cloud Anda.
          </Text>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {filteredTickets.map((t) => {
            const isAktif = t.status === 'Aktif';
            const isMobil = t.vehicle_type === 'Mobil';
            return (
              <View
                key={t.id}
                style={{
                  backgroundColor: palette.surfaceTint,
                  borderRadius: 12,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: palette.border,
                  opacity: isAktif ? 1 : 0.78,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: palette.ink }}>
                      {t.ticket_code}
                    </Text>
                    <View
                      style={{
                        backgroundColor: isMobil ? palette.mobilSoft : palette.motorSoft,
                        paddingHorizontal: 7,
                        paddingVertical: 2,
                        borderRadius: 5,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 10.5,
                          fontWeight: '700',
                          color: isMobil ? palette.mobil : palette.motor,
                        }}
                      >
                        {t.vehicle_type}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 6,
                      backgroundColor: isAktif ? palette.successSoft : palette.surfaceMuted,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 10.5,
                        fontWeight: '800',
                        color: isAktif ? palette.success : palette.inkMuted,
                      }}
                    >
                      {t.status.toUpperCase()}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <View style={{ gap: 4, flex: 1 }}>
                    <LicensePlateBadge plateNumber={t.plate_number} size="md" />
                    {t.vehicle_label ? (
                      <Text style={{ fontSize: 12.5, fontWeight: '700', color: palette.ink }}>
                        {t.vehicle_label}
                      </Text>
                    ) : null}
                    <Text style={globalStyles.subtitle}>{t.area_name}</Text>
                    <Text style={{ fontSize: 11, color: palette.inkMuted }}>
                      Masuk: {formatTanggalWaktu(new Date(t.checked_in_at))}
                    </Text>
                    {isAktif && ticketReminderIds[t.id] ? (
                      <Text style={{ fontSize: 11, fontWeight: '700', color: palette.primary }}>
                        Pengingat notifikasi aktif (batal otomatis saat Checkout)
                      </Text>
                    ) : null}
                  </View>
                </View>

                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end', marginTop: 10 }}>
                  <TouchableOpacity
                    style={[globalStyles.secondaryButton, { paddingVertical: 7, paddingHorizontal: 10 }]}
                    onPress={() => setActiveTicketModal(t)}
                  >
                    <Text style={globalStyles.secondaryButtonText}>E-Tiket</Text>
                  </TouchableOpacity>

                  {isAktif ? (
                    <TouchableOpacity
                      style={{
                        backgroundColor: palette.accentSoft,
                        borderColor: palette.accentBorder,
                        borderWidth: 1,
                        paddingVertical: 7,
                        paddingHorizontal: 10,
                        borderRadius: 8,
                      }}
                      onPress={() => handleCheckoutTicket(t)}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: palette.warning }}>
                        Checkout
                      </Text>
                    </TouchableOpacity>
                  ) : null}

                  <TouchableOpacity
                    style={{
                      backgroundColor: palette.dangerSoft,
                      borderColor: palette.dangerBorder,
                      borderWidth: 1,
                      paddingVertical: 7,
                      paddingHorizontal: 10,
                      borderRadius: 8,
                    }}
                    onPress={() => handleDeleteTicket(t)}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: palette.danger }}>
                      Hapus
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={globalStyles.container}>
      {!isWide ? (
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: palette.surface,
            padding: 8,
            gap: 8,
            borderBottomWidth: 1,
            borderBottomColor: palette.border,
          }}
        >
          <TouchableOpacity
            style={{
              flex: 1,
              paddingVertical: 10,
              alignItems: 'center',
              borderRadius: 8,
              backgroundColor: activeTab === 'baru' ? palette.primary : palette.surfaceTint,
            }}
            onPress={() => setActiveTab('baru')}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: '700',
                color: activeTab === 'baru' ? '#FFFFFF' : palette.inkSecondary,
              }}
            >
              Check-In Baru
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              flex: 1,
              paddingVertical: 10,
              alignItems: 'center',
              borderRadius: 8,
              backgroundColor: activeTab === 'riwayat' ? palette.primary : palette.surfaceTint,
            }}
            onPress={() => setActiveTab('riwayat')}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: '700',
                color: activeTab === 'riwayat' ? '#FFFFFF' : palette.inkSecondary,
              }}
            >
              Riwayat Tiket ({tickets.length})
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={palette.primary}
          />
        }
      >
        <ScreenContainer>
          {errorMessage ? (
            <View style={[globalStyles.errorContainer, { margin: 0, marginBottom: 14 }]}>
              <Text style={globalStyles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {isWide ? (
            <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>{renderCheckInForm()}</View>
              <View style={{ flex: 1.05 }}>{renderTicketHistory()}</View>
            </View>
          ) : activeTab === 'baru' ? (
            renderCheckInForm()
          ) : (
            renderTicketHistory()
          )}
        </ScreenContainer>
      </ScrollView>

      <BiometricTicketModal
        visible={!!activeTicketModal}
        ticket={
          activeTicketModal
            ? ({
                ticketCode: activeTicketModal.ticket_code,
                plateNumber: activeTicketModal.plate_number,
                vehicleLabel: activeTicketModal.vehicle_label,
                areaName: activeTicketModal.area_name,
                checkedInAtLabel: formatTanggalWaktu(new Date(activeTicketModal.checked_in_at)),
                statusLabel: activeTicketModal.status,
              } satisfies BiometricTicketInfo)
            : null
        }
        onClose={() => setActiveTicketModal(null)}
      />
    </SafeAreaView>
  );
}
