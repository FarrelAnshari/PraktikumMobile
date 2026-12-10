import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { LicensePlateBadge } from '../../components/LicensePlateBadge';
import { ScreenContainer } from '../../components/ScreenContainer';
import { useAuth } from '../../context/AuthContext';
import {
  formatFileSize,
  useMemberDocumentPicker,
} from '../../hooks/useMemberDocumentPicker';
import { fetchUserVehicles } from '../../services/supabaseParkingService';
import { globalStyles, palette } from '../../styles';
import type { UserVehicle, VehicleType } from '../../types/database';
import { formatRupiah, formatTanggalWaktu } from '../../utils/helpers';

interface MemberSubmission {
  submissionCode: string;
  planName: string;
  price: number;
  nim: string;
  plateNumber: string;
  vehicleType: VehicleType;
  documentName: string;
  documentSizeLabel: string;
  documentMimeType: string;
  submittedAt: string;
}

const MEMBER_PLANS: {
  id: VehicleType;
  title: string;
  price: number;
  benefit: string;
}[] = [
  {
    id: 'Motor',
    title: 'Member Bulanan Motor',
    price: 35000,
    benefit: 'Bebas akses GKB, Teknik, FMIPA & GSG 30 hari',
  },
  {
    id: 'Mobil',
    title: 'Member Bulanan Mobil',
    price: 75000,
    benefit: 'Prioritas Rektorat, Perpustakaan & Pascasarjana',
  },
];

export default function MemberScreen() {
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const isWide = width >= 900;

  const { document, isPicking, error: pickerError, pickDocument, clearDocument } =
    useMemberDocumentPicker();

  const [selectedPlan, setSelectedPlan] = useState<VehicleType>('Motor');
  const [nim, setNim] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [myVehicles, setMyVehicles] = useState<UserVehicle[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submission, setSubmission] = useState<MemberSubmission | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      fetchUserVehicles()
        .then((vehicles) => {
          if (active) setMyVehicles(vehicles);
        })
        .catch(() => {
          // Biarkan daftar kosong jika tabel belum siap
        });
      return () => {
        active = false;
      };
    }, [])
  );

  const activePlan =
    MEMBER_PLANS.find((p) => p.id === selectedPlan) ?? MEMBER_PLANS[0];

  const handlePickVehicle = (vehicle: UserVehicle) => {
    setPlateNumber(vehicle.plate_number);
    setSelectedPlan(vehicle.vehicle_type);
  };

  const handleSubmitMembership = () => {
    if (isSubmitting) return;
    setFormError(null);

    const cleanNim = nim.trim();
    const cleanPlate = plateNumber.trim().toUpperCase();

    if (!cleanNim) {
      setFormError('Masukkan NIM atau nomor identitas mahasiswa UMM.');
      return;
    }

    if (!cleanPlate) {
      setFormError('Masukkan nomor plat kendaraan yang didaftarkan.');
      return;
    }

    if (!document) {
      setFormError('Unggah berkas STNK (PDF atau foto dokumen) terlebih dahulu.');
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      const nextSubmission: MemberSubmission = {
        submissionCode: `MBR-${Date.now().toString().slice(-6)}`,
        planName: activePlan.title,
        price: activePlan.price,
        nim: cleanNim,
        plateNumber: cleanPlate,
        vehicleType: selectedPlan,
        documentName: document.name,
        documentSizeLabel: formatFileSize(document.size),
        documentMimeType: document.mimeType ?? 'application/octet-stream',
        submittedAt: new Date().toISOString(),
      };

      setSubmission(nextSubmission);
      setIsSubmitting(false);

      const successMsg = `Pengajuan ${nextSubmission.submissionCode} dengan berkas "${document.name}" berhasil dicatat untuk verifikasi petugas parkir UMM.`;
      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined') window.alert(successMsg);
      } else {
        Alert.alert('Pengajuan Terkirim', successMsg);
      }
    }, 450);
  };

  const renderPlanAndDocumentSection = () => (
    <View style={{ gap: 14 }}>
      {/* Paket Langganan */}
      <View style={globalStyles.clayCard}>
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
            <Ionicons name="card" size={19} color={palette.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={globalStyles.title}>Langganan Parkir Bulanan UMM</Text>
            <Text style={globalStyles.subtitle}>
              Pilih paket member dan unggah scan STNK untuk aktivasi
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: isWide ? 'row' : 'column', gap: 10 }}>
          {MEMBER_PLANS.map((plan) => {
            const active = selectedPlan === plan.id;
            const isMobil = plan.id === 'Mobil';
            return (
              <TouchableOpacity
                key={plan.id}
                onPress={() => setSelectedPlan(plan.id)}
                activeOpacity={0.85}
                style={{
                  flex: 1,
                  backgroundColor: active ? palette.primarySoft : palette.surfaceTint,
                  borderRadius: 14,
                  padding: 14,
                  borderWidth: 1.5,
                  borderColor: active ? palette.primary : palette.border,
                  borderBottomWidth: 3,
                  borderBottomColor: active ? palette.claySecondaryBottom : palette.clayCardBottom,
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 6,
                  }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      backgroundColor: isMobil ? palette.mobilSoft : palette.motorSoft,
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 6,
                    }}
                  >
                    <Ionicons
                      name={isMobil ? 'car-outline' : 'bicycle-outline'}
                      size={12}
                      color={isMobil ? palette.mobil : palette.motor}
                    />
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: isMobil ? palette.mobil : palette.motor,
                      }}
                    >
                      {plan.id}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: palette.primary }}>
                    {formatRupiah(plan.price)}/bln
                  </Text>
                </View>

                <Text style={{ fontSize: 14, fontWeight: '800', color: palette.ink }}>
                  {plan.title}
                </Text>
                <Text style={{ fontSize: 11.5, color: palette.inkSecondary, marginTop: 3 }}>
                  {plan.benefit}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Form Data Mahasiswa & Unggah Berkas */}
      <View style={globalStyles.clayCard}>
        <Text style={[globalStyles.title, { marginBottom: 4 }]}>Data Kendaraan &amp; Berkas STNK</Text>
        <Text style={[globalStyles.subtitle, { marginBottom: 14 }]}>
          Pemohon: {user?.email || 'Mahasiswa UMM'}
        </Text>

        {myVehicles.length > 0 ? (
          <View style={{ marginBottom: 12 }}>
            <Text
              style={{
                fontSize: 12,
                fontWeight: '700',
                color: palette.inkSecondary,
                marginBottom: 6,
              }}
            >
              Isi Cepat dari Garasi Saya
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {myVehicles.map((v) => {
                const selected = plateNumber.toUpperCase() === v.plate_number.toUpperCase();
                return (
                  <TouchableOpacity
                    key={v.id}
                    onPress={() => handlePickVehicle(v)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 10,
                      marginRight: 8,
                      borderWidth: 1.5,
                      borderColor: selected ? palette.primary : palette.border,
                      backgroundColor: selected ? palette.primarySoft : palette.surfaceTint,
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

        <Text style={{ fontSize: 12, fontWeight: '700', color: palette.inkSecondary, marginBottom: 6 }}>
          NIM Mahasiswa UMM
        </Text>
        <TextInput
          style={[globalStyles.input, { marginBottom: 12 }]}
          placeholder="Contoh: 202410370311001"
          placeholderTextColor={palette.inkMuted}
          value={nim}
          onChangeText={setNim}
          keyboardType="number-pad"
          editable={!isSubmitting}
        />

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
          {plateNumber.trim() ? <LicensePlateBadge plateNumber={plateNumber} size="sm" /> : null}
        </View>
        <TextInput
          style={[globalStyles.input, { marginBottom: 14 }]}
          placeholder="Contoh: N 4128 AAQ"
          placeholderTextColor={palette.inkMuted}
          value={plateNumber}
          onChangeText={(v) => setPlateNumber(v.toUpperCase())}
          autoCapitalize="characters"
          editable={!isSubmitting}
        />

        {/* Document Picker Section */}
        <Text style={{ fontSize: 12, fontWeight: '700', color: palette.inkSecondary, marginBottom: 6 }}>
          Dokumen Pendukung (Scan STNK PDF / Gambar, Maks. 5 MB)
        </Text>

        {pickerError ? (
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
              {pickerError}
            </Text>
          </View>
        ) : null}

        {document ? (
          <View style={[globalStyles.clayWell, { gap: 8, marginBottom: 14 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  backgroundColor: palette.primarySoft,
                  borderWidth: 1,
                  borderColor: palette.primaryBorder,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="document-text" size={18} color={palette.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{ fontSize: 13, fontWeight: '800', color: palette.ink }}
                  numberOfLines={1}
                >
                  {document.name}
                </Text>
                <Text style={{ fontSize: 11, color: palette.inkSecondary }}>
                  {formatFileSize(document.size)} • {document.mimeType ?? 'Dokumen'}
                </Text>
              </View>
            </View>

            <View style={{ gap: 4, paddingTop: 6, borderTopWidth: 1, borderTopColor: palette.border }}>
              <Text style={{ fontSize: 11, color: palette.inkMuted }}>
                Ukuran Byte: {document.size !== undefined ? `${document.size} bytes` : 'Tidak diketahui'}
              </Text>
              <Text style={{ fontSize: 11, color: palette.inkMuted }} numberOfLines={2}>
                URI: {document.uri}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              <TouchableOpacity
                style={[globalStyles.clayButtonSecondary, { flex: 1 }]}
                onPress={() => {
                  void pickDocument();
                }}
                disabled={isPicking || isSubmitting}
              >
                <Ionicons name="swap-horizontal-outline" size={15} color={palette.primary} />
                <Text style={globalStyles.secondaryButtonText}>Ganti Berkas</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  backgroundColor: palette.dangerSoft,
                  borderColor: palette.dangerBorder,
                  borderWidth: 1,
                  borderBottomWidth: 3,
                  borderBottomColor: '#DDB0AB',
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderRadius: 14,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                }}
                onPress={clearDocument}
                disabled={isPicking || isSubmitting}
              >
                <Ionicons name="trash-outline" size={15} color={palette.danger} />
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: palette.danger }}>
                  Hapus
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={[globalStyles.clayWell, { alignItems: 'center', paddingVertical: 18, gap: 10, marginBottom: 14 }]}>
            <Ionicons name="cloud-upload-outline" size={28} color={palette.inkMuted} />
            <Text style={{ fontSize: 12, color: palette.inkSecondary, textAlign: 'center' }}>
              Belum ada berkas STNK dipilih. Pilih file PDF atau foto STNK dari penyimpanan perangkat.
            </Text>
            <TouchableOpacity
              style={[globalStyles.clayButtonSecondary, { width: '100%' }]}
              onPress={() => {
                void pickDocument();
              }}
              disabled={isPicking || isSubmitting}
            >
              {isPicking ? (
                <>
                  <ActivityIndicator size="small" color={palette.primary} />
                  <Text style={globalStyles.secondaryButtonText}>Membuka Pengelola Berkas...</Text>
                </>
              ) : (
                <>
                  <Ionicons name="document-attach-outline" size={16} color={palette.primary} />
                  <Text style={globalStyles.secondaryButtonText}>Pilih Berkas STNK (PDF / Foto)</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {formError ? (
          <View
            style={{
              backgroundColor: palette.dangerSoft,
              borderColor: palette.dangerBorder,
              borderWidth: 1,
              borderRadius: 10,
              padding: 10,
              marginBottom: 12,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: palette.danger }}>
              {formError}
            </Text>
          </View>
        ) : null}

        <TouchableOpacity
          style={[globalStyles.clayButtonPrimary, isSubmitting && { opacity: 0.75 }]}
          onPress={handleSubmitMembership}
          disabled={isSubmitting}
          activeOpacity={0.85}
        >
          {isSubmitting ? (
            <>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text style={globalStyles.primaryButtonText}>Mengajukan Member...</Text>
            </>
          ) : (
            <>
              <Ionicons name="checkmark-done-outline" size={17} color="#FFFFFF" />
              <Text style={globalStyles.primaryButtonText}>Ajukan Langganan Member</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderStatusCard = () => (
    <View style={globalStyles.clayCard}>
      <Text style={globalStyles.title}>Status Pengajuan Member</Text>
      <Text style={[globalStyles.subtitle, { marginBottom: 14 }]}>
        Verifikasi berkas STNK oleh petugas parkir Kampus III UMM
      </Text>

      {submission ? (
        <View style={[globalStyles.clayWell, { gap: 10 }]}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 13.5, fontWeight: '800', color: palette.ink }}>
              {submission.submissionCode}
            </Text>
            <View
              style={{
                backgroundColor: palette.successSoft,
                borderWidth: 1,
                borderColor: palette.successBorder,
                paddingHorizontal: 9,
                paddingVertical: 3,
                borderRadius: 999,
              }}
            >
              <Text style={{ fontSize: 10.5, fontWeight: '800', color: palette.success }}>
                BERKAS DITERIMA
              </Text>
            </View>
          </View>

          <LicensePlateBadge plateNumber={submission.plateNumber} size="md" />

          <View style={{ gap: 5, paddingTop: 6, borderTopWidth: 1, borderTopColor: palette.border }}>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: palette.ink }}>
              {submission.planName} ({formatRupiah(submission.price)}/bln)
            </Text>
            <Text style={{ fontSize: 12, color: palette.inkSecondary }}>
              NIM Pemohon: {submission.nim}
            </Text>
            <Text style={{ fontSize: 12, color: palette.inkSecondary }}>
              Berkas: {submission.documentName} ({submission.documentSizeLabel})
            </Text>
            <Text style={{ fontSize: 11, color: palette.inkMuted }}>
              MIME: {submission.documentMimeType}
            </Text>
            <Text style={{ fontSize: 11, color: palette.inkMuted }}>
              Dikirim: {formatTanggalWaktu(new Date(submission.submittedAt))}
            </Text>
          </View>
        </View>
      ) : (
        <View style={[globalStyles.clayWell, { alignItems: 'center', paddingVertical: 28, gap: 8 }]}>
          <Ionicons name="folder-open-outline" size={30} color={palette.inkMuted} />
          <Text style={[globalStyles.title, { fontSize: 14 }]}>Belum Ada Pengajuan</Text>
          <Text style={[globalStyles.subtitle, { textAlign: 'center' }]}>
            Lengkapi NIM, nomor plat, dan unggah berkas STNK untuk melihat ringkasan pengajuan member bulanan Anda.
          </Text>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={globalStyles.container}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <ScreenContainer>
          {isWide ? (
            <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }}>
              <View style={{ flex: 1.25 }}>{renderPlanAndDocumentSection()}</View>
              <View style={{ flex: 0.9 }}>{renderStatusCard()}</View>
            </View>
          ) : (
            <View style={{ gap: 14 }}>
              {renderPlanAndDocumentSection()}
              {renderStatusCard()}
            </View>
          )}
        </ScreenContainer>
      </ScrollView>
    </SafeAreaView>
  );
}
