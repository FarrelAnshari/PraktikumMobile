import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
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

import { useAuth } from '../../context/AuthContext';
import { INITIAL_PARKING_AREAS } from '../../data/parkingAreas';
import { ScreenContainer } from '../../components/ScreenContainer';
import { fetchParkingTickets } from '../../services/supabaseParkingService';
import { globalStyles, palette } from '../../styles';
import type { ParkingTicket } from '../../types/database';
import { ParkingArea } from '../../types/parking';
import {
  calculateParkingStatistics,
  computeDynamicParkingAreas,
  formatRupiah,
  formatTanggalWaktu,
  getTopAvailableAreas,
} from '../../utils/helpers';

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;

  const [query, setQuery] = useState<string>('');
  const [kategori, setKategori] = useState<string>('Semua');
  const [tickets, setTickets] = useState<ParkingTicket[]>([]);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [daftarHasil, setDaftarHasil] = useState<ParkingArea[]>(INITIAL_PARKING_AREAS);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});

  const loadTickets = useCallback(async () => {
    try {
      const data = await fetchParkingTickets();
      setTickets(data);
    } catch {
      // Tetap tampilkan kapasitas baseline jika tabel belum siap
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadTickets();
    }, [loadTickets])
  );

  const dynamicAreas = useMemo(
    () => computeDynamicParkingAreas(INITIAL_PARKING_AREAS, tickets),
    [tickets]
  );

  const activeTicketsCount = useMemo(
    () => tickets.filter((t) => t.status === 'Aktif').length,
    [tickets]
  );

  useEffect(() => {
    const hasil = dynamicAreas.filter((item: ParkingArea) => {
      const matchSearch =
        item.namaArea.toLowerCase().includes(query.toLowerCase()) ||
        (item.lokasiGedung ?? '').toLowerCase().includes(query.toLowerCase());
      const matchKategori = kategori === 'Semua' ? true : item.tipeKendaraan === kategori;
      return matchSearch && matchKategori;
    });
    setDaftarHasil(hasil);
  }, [query, kategori, dynamicAreas]);

  const stats = calculateParkingStatistics(dynamicAreas);
  const topAvailable = getTopAvailableAreas(dynamicAreas, 3);

  const userName =
    (user?.user_metadata?.full_name as string | undefined)?.trim() ||
    user?.email?.split('@')[0] ||
    'Pengguna';

  const handleToggleFavorite = (areaId: string) => {
    setFavorites((prev) => ({
      ...prev,
      [areaId]: !prev[areaId],
    }));
  };

  const getStatusMeta = (status: string) => {
    if (status === 'Penuh') {
      return { color: palette.danger, bg: palette.dangerSoft, border: palette.dangerBorder };
    }
    if (status === 'Ramai') {
      return { color: palette.warning, bg: palette.warningSoft, border: palette.warningBorder };
    }
    return { color: palette.success, bg: palette.successSoft, border: palette.successBorder };
  };

  const renderHeader = () => (
    <ScreenContainer style={{ paddingHorizontal: 16, paddingTop: 14 }}>
      {/* Capacity Summary Banner */}
      <View
        style={{
          backgroundColor: palette.primary,
          borderRadius: 16,
          padding: isWide ? 22 : 16,
          marginBottom: 16,
          borderBottomWidth: 4,
          borderBottomColor: palette.accent,
        }}
      >
        <View
          style={{
            flexDirection: isWide ? 'row' : 'column',
            justifyContent: 'space-between',
            alignItems: isWide ? 'center' : 'flex-start',
            gap: 12,
            marginBottom: 14,
          }}
        >
          <View>
            <Text style={{ fontSize: 12, color: '#CFE2DA', fontWeight: '600' }}>
              Halo, {userName} • {formatTanggalWaktu(new Date())}
            </Text>
            <Text style={{ fontSize: 19, fontWeight: '800', color: '#FFFFFF', marginTop: 2 }}>
              Monitoring Parkir Kampus
            </Text>
          </View>

          <View
            style={{
              backgroundColor: 'rgba(255,255,255,0.12)',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.2)',
            }}
          >
            <Text style={{ fontSize: 11.5, color: '#FBF3E2', fontWeight: '700' }}>
              Terisi rata-rata {stats.rataRataOccupancy}% • Terpadat: {stats.areaTerpadat}
              {activeTicketsCount > 0 ? ` • ${activeTicketsCount} tiket aktif Anda` : ''}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(255,255,255,0.1)',
              padding: 12,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.16)',
            }}
          >
            <Text style={{ fontSize: 20, fontWeight: '800', color: '#FFFFFF' }}>
              {stats.totalKapasitas}
            </Text>
            <Text style={{ fontSize: 11, color: '#D3E5DD', marginTop: 2 }}>Kapasitas Total</Text>
          </View>

          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(255,255,255,0.1)',
              padding: 12,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.16)',
            }}
          >
            <Text style={{ fontSize: 20, fontWeight: '800', color: '#F6C270' }}>
              {stats.totalTerisi}
            </Text>
            <Text style={{ fontSize: 11, color: '#D3E5DD', marginTop: 2 }}>Kendaraan Masuk</Text>
          </View>

          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(255,255,255,0.1)',
              padding: 12,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.16)',
            }}
          >
            <Text style={{ fontSize: 20, fontWeight: '800', color: '#A7E3C3' }}>
              {stats.totalTersedia}
            </Text>
            <Text style={{ fontSize: 11, color: '#D3E5DD', marginTop: 2 }}>Slot Kosong</Text>
          </View>
        </View>
      </View>

      {/* Recommended Areas */}
      <View style={{ marginBottom: 14 }}>
        <Text
          style={{
            fontSize: 13,
            fontWeight: '700',
            color: palette.inkSecondary,
            marginBottom: 8,
          }}
        >
          Rekomendasi Kantong Parkir Terlonggar
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {topAvailable.map((rec) => {
            const sisa = Math.max(0, rec.kapasitasTotal - rec.slotTerisi);
            const isMobil = rec.tipeKendaraan === 'Mobil';
            return (
              <TouchableOpacity
                key={rec.id}
                onPress={() => router.push({ pathname: '/area/[id]', params: { id: rec.id } })}
                activeOpacity={0.8}
                style={{
                  backgroundColor: palette.surface,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderRadius: 12,
                  marginRight: 10,
                  borderWidth: 1,
                  borderColor: palette.border,
                  minWidth: 210,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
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
                      {rec.tipeKendaraan}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: palette.success }}>
                    Sisa {sisa} slot
                  </Text>
                </View>
                <Text style={{ fontSize: 13, fontWeight: '800', color: palette.ink }} numberOfLines={1}>
                  {rec.namaArea}
                </Text>
                <Text style={{ fontSize: 11, color: palette.inkMuted, marginTop: 2 }}>
                  Tarif {formatRupiah(rec.tarifPerJam || 2000)}/jam
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Search & Filter Row */}
      <View
        style={{
          flexDirection: isWide ? 'row' : 'column',
          gap: 10,
          alignItems: isWide ? 'center' : 'stretch',
          marginBottom: 12,
        }}
      >
        <View
          style={[
            globalStyles.input,
            {
              flex: isWide ? 1 : undefined,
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
            placeholder="Cari nama area atau gedung kampus..."
            placeholderTextColor={palette.inkMuted}
            value={query}
            onChangeText={setQuery}
          />
          {query.length > 0 ? (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={16} color={palette.inkMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={{ flexDirection: 'row', gap: 6 }}>
          {['Semua', 'Motor', 'Mobil'].map((cat) => {
            const isSelected = kategori === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setKategori(cat)}
                style={{
                  paddingVertical: 9,
                  paddingHorizontal: 14,
                  borderRadius: 10,
                  backgroundColor: isSelected ? palette.primary : palette.surface,
                  borderWidth: 1,
                  borderColor: isSelected ? palette.primary : palette.border,
                }}
              >
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: '700',
                    color: isSelected ? '#FFFFFF' : palette.inkSecondary,
                  }}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <Text style={[globalStyles.title, { fontSize: 14.5, marginBottom: 6 }]}>
        Daftar Kantong Parkir ({daftarHasil.length})
      </Text>
    </ScreenContainer>
  );

  const renderItem = ({ item }: { item: ParkingArea }) => {
    const sisaSlot = Math.max(0, item.kapasitasTotal - item.slotTerisi);
    const occupancy = Math.round((item.slotTerisi / item.kapasitasTotal) * 100);
    const statusMeta = getStatusMeta(item.status);
    const isFav = favorites[item.id] || false;
    const isMobil = item.tipeKendaraan === 'Mobil';

    return (
      <View
        style={{
          flex: isWide ? 1 : undefined,
          backgroundColor: palette.surface,
          borderRadius: 14,
          padding: 15,
          borderWidth: 1,
          borderColor: palette.border,
          borderLeftWidth: 4,
          borderLeftColor: statusMeta.color,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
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
                  {item.tipeKendaraan}
                </Text>
              </View>

              <View
                style={{
                  backgroundColor: statusMeta.bg,
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  borderRadius: 6,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: statusMeta.color }}>
                  {item.status}
                </Text>
              </View>
            </View>

            <Text style={globalStyles.title}>{item.namaArea}</Text>
            <Text style={globalStyles.subtitle} numberOfLines={1}>
              {item.lokasiGedung || 'Kampus Utama'}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => handleToggleFavorite(item.id)}
            style={{
              padding: 7,
              borderRadius: 8,
              backgroundColor: isFav ? palette.accentSoft : palette.surfaceTint,
              borderWidth: 1,
              borderColor: isFav ? palette.accentBorder : palette.border,
            }}
          >
            <Ionicons
              name={isFav ? 'bookmark' : 'bookmark-outline'}
              size={16}
              color={isFav ? palette.accent : palette.inkMuted}
            />
          </TouchableOpacity>
        </View>

        <View
          style={{
            height: 7,
            backgroundColor: palette.surfaceMuted,
            borderRadius: 4,
            marginVertical: 12,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              height: '100%',
              width: `${Math.min(occupancy, 100)}%`,
              backgroundColor: statusMeta.color,
            }}
          />
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={{ fontSize: 12.5, color: palette.inkSecondary }}>
              Tersedia:{' '}
              <Text style={{ fontWeight: '800', color: statusMeta.color }}>{sisaSlot}</Text> /{' '}
              {item.kapasitasTotal} slot
            </Text>
            <Text style={{ fontSize: 11.5, color: palette.inkMuted, fontWeight: '600', marginTop: 1 }}>
              Tarif {formatRupiah(item.tarifPerJam || 2000)}/jam
            </Text>
          </View>

          <TouchableOpacity
            style={[globalStyles.secondaryButton, { paddingVertical: 8, paddingHorizontal: 12 }]}
            onPress={() =>
              router.push({
                pathname: '/area/[id]',
                params: { id: item.id },
              })
            }
            activeOpacity={0.8}
          >
            <Text style={globalStyles.secondaryButtonText}>Detail</Text>
            <Ionicons name="chevron-forward" size={14} color={palette.primary} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={globalStyles.container}>
      <FlatList
        key={isWide ? 'grid-2' : 'grid-1'}
        numColumns={isWide ? 2 : 1}
        data={daftarHasil}
        keyExtractor={(item: ParkingArea) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={renderHeader()}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadTickets();
            }}
            tintColor={palette.primary}
          />
        }
        columnWrapperStyle={
          isWide
            ? {
                width: '100%',
                maxWidth: 980,
                alignSelf: 'center',
                paddingHorizontal: 16,
                gap: 12,
                marginBottom: 12,
              }
            : undefined
        }
        ItemSeparatorComponent={isWide ? undefined : () => <View style={{ height: 10 }} />}
        contentContainerStyle={{
          paddingBottom: 32,
          ...(isWide ? {} : { paddingHorizontal: 0 }),
        }}
        CellRendererComponent={({ children, style, ...rest }) =>
          isWide ? (
            <View style={style} {...rest}>
              {children}
            </View>
          ) : (
            <View style={[style, { paddingHorizontal: 16 }]} {...rest}>
              {children}
            </View>
          )
        }
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}
