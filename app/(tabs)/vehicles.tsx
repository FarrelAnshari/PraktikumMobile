import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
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
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { LicensePlateBadge } from '../../components/LicensePlateBadge';
import { ScreenContainer } from '../../components/ScreenContainer';
import { useAuth } from '../../context/AuthContext';
import {
  createUserVehicle,
  deleteUserVehicle,
  fetchUserVehicles,
} from '../../services/supabaseParkingService';
import { getVehicles } from '../../services/vehicleService';
import { globalStyles, palette } from '../../styles';
import {
  INDONESIAN_VEHICLE_PRESETS,
  type UserVehicle,
  type VehiclePreset,
  type VehicleType,
} from '../../types/database';
import type { VehicleItem } from '../../types/vehicle';

export default function VehiclesTabScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const isWide = width >= 840;

  const [section, setSection] = useState<'garage' | 'catalog'>('garage');

  // --- Garasi Saya (Supabase CRUD + RLS) ---
  const [myVehicles, setMyVehicles] = useState<UserVehicle[]>([]);
  const [garageFilter, setGarageFilter] = useState<'Semua' | VehicleType>('Semua');
  const [isLoadingGarage, setIsLoadingGarage] = useState(true);
  const [isRefreshingGarage, setIsRefreshingGarage] = useState(false);
  const [garageError, setGarageError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [isSavingVehicle, setIsSavingVehicle] = useState(false);

  const [vehicleType, setVehicleType] = useState<VehicleType>('Motor');
  const [brand, setBrand] = useState('Honda');
  const [model, setModel] = useState('Vario 160');
  const [plateNumber, setPlateNumber] = useState('');
  const [color, setColor] = useState('Hitam Doff');

  // --- Katalog API (Modul 3 External API) ---
  const [apiVehicles, setApiVehicles] = useState<VehicleItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingApi, setLoadingApi] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadGarage = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setIsLoadingGarage(true);
    }
    setGarageError(null);
    try {
      const data = await fetchUserVehicles();
      setMyVehicles(data);
    } catch (err) {
      setGarageError(
        err instanceof Error ? err.message : 'Gagal memuat kendaraan dari Supabase.'
      );
    } finally {
      setIsLoadingGarage(false);
      setIsRefreshingGarage(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadGarage(myVehicles.length === 0);
    }, [loadGarage, myVehicles.length])
  );

  const loadApiCatalog = useCallback(async () => {
    try {
      setLoadingApi(true);
      setApiError(null);
      const data = await getVehicles();
      setApiVehicles(data);
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Gagal memuat katalog External API.'
      );
    } finally {
      setLoadingApi(false);
    }
  }, []);

  useEffect(() => {
    void loadApiCatalog();
  }, [loadApiCatalog]);

  const handleSelectPreset = (preset: VehiclePreset) => {
    setVehicleType(preset.vehicle_type);
    setBrand(preset.brand);
    setModel(preset.model);
    setColor(preset.defaultColor);
  };

  const handleAddVehicle = async () => {
    if (isSavingVehicle) return;
    const cleanPlate = plateNumber.trim().toUpperCase();
    const cleanBrand = brand.trim();
    const cleanModel = model.trim();
    const cleanColor = color.trim() || 'Hitam';

    if (!cleanPlate || !cleanBrand || !cleanModel) {
      Alert.alert('Perhatian', 'Lengkapi merk, model, dan nomor plat kendaraan.');
      return;
    }

    if (!user?.id) {
      setGarageError('Sesi pengguna tidak ditemukan. Silakan masuk ulang.');
      return;
    }

    const optimisticId = `temp-${Date.now()}`;
    const optimisticVehicle: UserVehicle = {
      id: optimisticId,
      user_id: user.id,
      plate_number: cleanPlate,
      vehicle_type: vehicleType,
      brand: cleanBrand,
      model: cleanModel,
      color: cleanColor,
      created_at: new Date().toISOString(),
    };

    setGarageError(null);
    setIsSavingVehicle(true);
    setMyVehicles((prev) => [optimisticVehicle, ...prev]);

    try {
      const created = await createUserVehicle(user.id, {
        plate_number: cleanPlate,
        vehicle_type: vehicleType,
        brand: cleanBrand,
        model: cleanModel,
        color: cleanColor,
      });
      setMyVehicles((prev) => prev.map((v) => (v.id === optimisticId ? created : v)));
      setPlateNumber('');
      setShowAddForm(false);
    } catch (err) {
      setMyVehicles((prev) => prev.filter((v) => v.id !== optimisticId));
      setGarageError(
        err instanceof Error ? err.message : 'Gagal menyimpan kendaraan ke Supabase.'
      );
    } finally {
      setIsSavingVehicle(false);
    }
  };

  const executeDeleteVehicle = async (item: UserVehicle) => {
    const previous = myVehicles;
    setGarageError(null);
    setMyVehicles((prev) => prev.filter((v) => v.id !== item.id));
    try {
      await deleteUserVehicle(item.id);
    } catch (err) {
      setMyVehicles(previous);
      setGarageError(
        err instanceof Error ? err.message : 'Gagal menghapus kendaraan.'
      );
    }
  };

  const handleDeleteVehicle = (item: UserVehicle) => {
    const msg = `Hapus ${item.brand} ${item.model} (${item.plate_number}) dari garasi?`;
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || window.confirm(msg)) {
        void executeDeleteVehicle(item);
      }
      return;
    }

    Alert.alert('Hapus Kendaraan', msg, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: () => {
          void executeDeleteVehicle(item);
        },
      },
    ]);
  };

  const handleQuickCheckIn = (item: UserVehicle) => {
    router.push({
      pathname: '/(tabs)/checkin',
      params: {
        plate: item.plate_number,
        type: item.vehicle_type,
        label: `${item.brand} ${item.model}`,
      },
    });
  };

  const filteredGarage = myVehicles.filter((v) =>
    garageFilter === 'Semua' ? true : v.vehicle_type === garageFilter
  );

  const filteredPresets = INDONESIAN_VEHICLE_PRESETS.filter(
    (p) => p.vehicle_type === vehicleType
  );

  const filteredApiVehicles = apiVehicles.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      (item.brand && item.brand.toLowerCase().includes(q))
    );
  });

  const renderGarageSection = () => (
    <View style={{ gap: 14 }}>
      <View
        style={{
          backgroundColor: palette.surface,
          borderRadius: 14,
          padding: 16,
          borderWidth: 1,
          borderColor: palette.border,
          flexDirection: isWide ? 'row' : 'column',
          justifyContent: 'space-between',
          alignItems: isWide ? 'center' : 'flex-start',
          gap: 12,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={[globalStyles.title, { fontSize: 17 }]}>
            Garasi Kendaraan Pribadi ({myVehicles.length})
          </Text>
          <Text style={globalStyles.subtitle}>
            Simpan motor &amp; mobil Anda (Honda, Yamaha, Toyota, Daihatsu) di database Supabase RLS untuk Check-In 1-tap.
          </Text>
        </View>

        <TouchableOpacity
          style={[
            showAddForm ? globalStyles.secondaryButton : globalStyles.primaryButton,
            { paddingVertical: 10, paddingHorizontal: 14 },
          ]}
          onPress={() => setShowAddForm((prev) => !prev)}
        >
          <Ionicons
            name={showAddForm ? 'close-outline' : 'add-circle-outline'}
            size={16}
            color={showAddForm ? palette.primary : '#FFFFFF'}
          />
          <Text
            style={
              showAddForm ? globalStyles.secondaryButtonText : globalStyles.primaryButtonText
            }
          >
            {showAddForm ? 'Tutup Form' : 'Tambah Kendaraan'}
          </Text>
        </TouchableOpacity>
      </View>

      {garageError ? (
        <View style={[globalStyles.errorContainer, { margin: 0 }]}>
          <Text style={globalStyles.errorText}>{garageError}</Text>
        </View>
      ) : null}

      {showAddForm ? (
        <View
          style={{
            backgroundColor: palette.surface,
            borderRadius: 14,
            padding: 16,
            borderWidth: 1,
            borderColor: palette.primaryBorder,
          }}
        >
          <Text style={[globalStyles.title, { marginBottom: 4 }]}>
            Daftarkan Kendaraan ke Garasi
          </Text>
          <Text style={[globalStyles.subtitle, { marginBottom: 12 }]}>
            Pilih preset model populer Indonesia atau ketik sendiri.
          </Text>

          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            {(['Motor', 'Mobil'] as const).map((t) => {
              const active = vehicleType === t;
              const activeBg = t === 'Motor' ? palette.motor : palette.mobil;
              return (
                <TouchableOpacity
                  key={t}
                  onPress={() => {
                    setVehicleType(t);
                    const firstPreset = INDONESIAN_VEHICLE_PRESETS.find(
                      (p) => p.vehicle_type === t
                    );
                    if (firstPreset) {
                      setBrand(firstPreset.brand);
                      setModel(firstPreset.model);
                      setColor(firstPreset.defaultColor);
                    }
                  }}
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

          <Text style={{ fontSize: 12, fontWeight: '700', color: palette.inkSecondary, marginBottom: 6 }}>
            Preset Populer ({vehicleType})
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            {filteredPresets.map((preset) => {
              const selected = brand === preset.brand && model === preset.model;
              return (
                <TouchableOpacity
                  key={preset.id}
                  onPress={() => handleSelectPreset(preset)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 8,
                    marginRight: 8,
                    backgroundColor: selected ? palette.primarySoft : palette.surfaceTint,
                    borderWidth: 1,
                    borderColor: selected ? palette.primary : palette.border,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: selected ? palette.primary : palette.inkSecondary,
                    }}
                  >
                    {preset.brand} {preset.model}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={{ flexDirection: isWide ? 'row' : 'column', gap: 10, marginBottom: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: palette.inkSecondary, marginBottom: 4 }}>
                Merk
              </Text>
              <TextInput
                style={globalStyles.input}
                value={brand}
                onChangeText={setBrand}
                placeholder="Contoh: Honda / Toyota"
                placeholderTextColor={palette.inkMuted}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: palette.inkSecondary, marginBottom: 4 }}>
                Model / Tipe
              </Text>
              <TextInput
                style={globalStyles.input}
                value={model}
                onChangeText={setModel}
                placeholder="Contoh: Vario 160 / Avanza"
                placeholderTextColor={palette.inkMuted}
              />
            </View>
          </View>

          <View style={{ flexDirection: isWide ? 'row' : 'column', gap: 10, marginBottom: 14 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: palette.inkSecondary, marginBottom: 4 }}>
                Nomor Plat
              </Text>
              <TextInput
                style={globalStyles.input}
                value={plateNumber}
                onChangeText={(v) => setPlateNumber(v.toUpperCase())}
                placeholder="Contoh: N 4128 AAQ"
                placeholderTextColor={palette.inkMuted}
                autoCapitalize="characters"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: palette.inkSecondary, marginBottom: 4 }}>
                Warna
              </Text>
              <TextInput
                style={globalStyles.input}
                value={color}
                onChangeText={setColor}
                placeholder="Contoh: Hitam Doff"
                placeholderTextColor={palette.inkMuted}
              />
            </View>
          </View>

          <TouchableOpacity
            style={[globalStyles.primaryButton, isSavingVehicle && { opacity: 0.7 }]}
            onPress={handleAddVehicle}
            disabled={isSavingVehicle}
          >
            {isSavingVehicle ? (
              <>
                <ActivityIndicator size="small" color="#FFFFFF" />
                <Text style={globalStyles.primaryButtonText}>Menyimpan...</Text>
              </>
            ) : (
              <Text style={globalStyles.primaryButtonText}>Simpan ke Garasi Saya</Text>
            )}
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 6 }}>
        {(['Semua', 'Motor', 'Mobil'] as const).map((cat) => {
          const active = garageFilter === cat;
          return (
            <TouchableOpacity
              key={cat}
              onPress={() => setGarageFilter(cat)}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 7,
                borderRadius: 9,
                backgroundColor: active ? palette.primary : palette.surface,
                borderWidth: 1,
                borderColor: active ? palette.primary : palette.border,
              }}
            >
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: '700',
                  color: active ? '#FFFFFF' : palette.inkSecondary,
                }}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {isLoadingGarage ? (
        <View style={{ paddingVertical: 40, alignItems: 'center' }}>
          <ActivityIndicator size="large" color={palette.primary} />
          <Text style={[globalStyles.subtitle, { marginTop: 10 }]}>
            Memuat garasi kendaraan...
          </Text>
        </View>
      ) : filteredGarage.length === 0 ? (
        <View
          style={{
            backgroundColor: palette.surface,
            borderRadius: 14,
            padding: 28,
            borderWidth: 1,
            borderColor: palette.border,
            alignItems: 'center',
          }}
        >
          <Ionicons name="car-sport-outline" size={32} color={palette.inkMuted} />
          <Text style={[globalStyles.title, { marginTop: 10 }]}>Garasi Masih Kosong</Text>
          <Text style={[globalStyles.subtitle, { textAlign: 'center', marginTop: 4 }]}>
            Tambahkan motor atau mobil Anda (seperti Honda Vario, Yamaha NMAX, atau Toyota Avanza) agar Check-In lebih cepat.
          </Text>
        </View>
      ) : (
        <View
          style={{
            flexDirection: isWide ? 'row' : 'column',
            flexWrap: isWide ? 'wrap' : 'nowrap',
            gap: 12,
          }}
        >
          {filteredGarage.map((item) => {
            const isMobil = item.vehicle_type === 'Mobil';
            return (
              <View
                key={item.id}
                style={{
                  width: isWide ? '48.8%' : '100%',
                  backgroundColor: palette.surface,
                  borderRadius: 14,
                  padding: 15,
                  borderWidth: 1,
                  borderColor: palette.border,
                  borderTopWidth: 3,
                  borderTopColor: isMobil ? palette.mobil : palette.motor,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <LicensePlateBadge plateNumber={item.plate_number} size="md" />
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      backgroundColor: isMobil ? palette.mobilSoft : palette.motorSoft,
                      paddingHorizontal: 8,
                      paddingVertical: 4,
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
                      {item.vehicle_type}
                    </Text>
                  </View>
                </View>

                <Text style={[globalStyles.title, { fontSize: 15.5 }]}>
                  {item.brand} {item.model}
                </Text>
                <Text style={globalStyles.subtitle}>Warna: {item.color}</Text>

                <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
                  <TouchableOpacity
                    style={[globalStyles.primaryButton, { flex: 1, paddingVertical: 9 }]}
                    onPress={() => handleQuickCheckIn(item)}
                  >
                    <Ionicons name="ticket-outline" size={14} color="#FFFFFF" />
                    <Text style={[globalStyles.primaryButtonText, { fontSize: 12.5 }]}>
                      Check-In Cepat
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={{
                      backgroundColor: palette.dangerSoft,
                      borderColor: palette.dangerBorder,
                      borderWidth: 1,
                      paddingHorizontal: 12,
                      paddingVertical: 9,
                      borderRadius: 10,
                      justifyContent: 'center',
                    }}
                    onPress={() => handleDeleteVehicle(item)}
                  >
                    <Ionicons name="trash-outline" size={15} color={palette.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );

  const renderCatalogSection = () => (
    <View style={{ gap: 12 }}>
      <TouchableOpacity
        style={{
          backgroundColor: palette.surface,
          borderRadius: 14,
          padding: 14,
          borderWidth: 1,
          borderColor: palette.accentBorder,
          borderLeftWidth: 4,
          borderLeftColor: palette.accent,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
        onPress={() => router.push('/vehicles/promise-demo')}
        activeOpacity={0.85}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              backgroundColor: palette.accentSoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="git-branch-outline" size={18} color={palette.warning} />
          </View>
          <View>
            <Text style={{ fontSize: 13.5, fontWeight: '800', color: palette.ink }}>
              Demo Promise (.then / .catch)
            </Text>
            <Text style={{ fontSize: 11.5, color: palette.inkMuted }}>
              Materi Modul 3 — Eksplorasi rantai Promise
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={palette.inkSecondary} />
      </TouchableOpacity>

      <View
        style={[
          globalStyles.input,
          {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingVertical: 0,
            backgroundColor: palette.surface,
          },
        ]}
      >
        <Ionicons name="search-outline" size={16} color={palette.inkMuted} />
        <TextInput
          style={{ flex: 1, paddingVertical: 10, fontSize: 13.5, color: palette.ink }}
          placeholder="Cari referensi kendaraan DummyJSON API..."
          placeholderTextColor={palette.inkMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 ? (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={16} color={palette.inkMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {loadingApi ? (
        <View style={{ paddingVertical: 36, alignItems: 'center' }}>
          <ActivityIndicator size="large" color={palette.primary} />
          <Text style={[globalStyles.subtitle, { marginTop: 10 }]}>
            Mengambil katalog External API...
          </Text>
        </View>
      ) : apiError ? (
        <View style={[globalStyles.errorContainer, { margin: 0 }]}>
          <Text style={globalStyles.errorText}>{apiError}</Text>
        </View>
      ) : (
        <View
          style={{
            flexDirection: isWide ? 'row' : 'column',
            flexWrap: isWide ? 'wrap' : 'nowrap',
            gap: 12,
          }}
        >
          {filteredApiVehicles.map((item) => (
            <View
              key={item.id}
              style={{
                width: isWide ? '48.8%' : '100%',
                backgroundColor: palette.surface,
                borderRadius: 14,
                padding: 14,
                borderWidth: 1,
                borderColor: palette.border,
                flexDirection: 'row',
                gap: 12,
              }}
            >
              {item.thumbnail ? (
                <Image
                  source={{ uri: item.thumbnail }}
                  style={{
                    width: 80,
                    height: 80,
                    borderRadius: 10,
                    backgroundColor: palette.surfaceMuted,
                  }}
                  resizeMode="cover"
                />
              ) : (
                <View
                  style={{
                    width: 80,
                    height: 80,
                    borderRadius: 10,
                    backgroundColor: palette.surfaceTint,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <Ionicons name="car-outline" size={24} color={palette.inkMuted} />
                </View>
              )}

              <View style={{ flex: 1, justifyContent: 'space-between' }}>
                <View>
                  <Text style={globalStyles.title} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={globalStyles.subtitle}>Merk: {item.brand || 'Standar'}</Text>
                  <Text style={{ fontSize: 11, color: palette.inkMuted, marginTop: 4 }}>
                    Referensi External API • Stok {item.stock} unit
                  </Text>
                </View>

                <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 8 }}>
                  <TouchableOpacity
                    style={[globalStyles.secondaryButton, { paddingVertical: 6, paddingHorizontal: 12 }]}
                    onPress={() =>
                      router.push({
                        pathname: '/vehicles/[id]',
                        params: { id: item.id.toString() },
                      })
                    }
                  >
                    <Text style={globalStyles.secondaryButtonText}>Detail</Text>
                    <Ionicons name="chevron-forward" size={13} color={palette.primary} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={globalStyles.container}>
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: palette.surface,
          padding: 8,
          gap: 8,
          borderBottomWidth: 1,
          borderBottomColor: palette.border,
          justifyContent: 'center',
        }}
      >
        <ScreenContainer
          style={{
            flexDirection: 'row',
            gap: 8,
          }}
        >
          <TouchableOpacity
            style={{
              flex: 1,
              paddingVertical: 10,
              alignItems: 'center',
              borderRadius: 8,
              backgroundColor: section === 'garage' ? palette.primary : palette.surfaceTint,
            }}
            onPress={() => setSection('garage')}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: '700',
                color: section === 'garage' ? '#FFFFFF' : palette.inkSecondary,
              }}
            >
              Garasi Saya ({myVehicles.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              flex: 1,
              paddingVertical: 10,
              alignItems: 'center',
              borderRadius: 8,
              backgroundColor: section === 'catalog' ? palette.primary : palette.surfaceTint,
            }}
            onPress={() => setSection('catalog')}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: '700',
                color: section === 'catalog' ? '#FFFFFF' : palette.inkSecondary,
              }}
            >
              Katalog External API ({apiVehicles.length})
            </Text>
          </TouchableOpacity>
        </ScreenContainer>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshingGarage}
            onRefresh={() => {
              setIsRefreshingGarage(true);
              void loadGarage(false);
            }}
            tintColor={palette.primary}
          />
        }
      >
        <ScreenContainer>
          {section === 'garage' ? renderGarageSection() : renderCatalogSection()}
        </ScreenContainer>
      </ScrollView>
    </SafeAreaView>
  );
}
