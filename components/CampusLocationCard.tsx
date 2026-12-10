import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import {
  CAMPUS_RADIUS_METERS,
  UMM_CAMPUS_COORDS,
  formatDistance,
  type UseCampusLocationResult,
} from '../hooks/useCampusLocation';
import { globalStyles, palette } from '../styles';

interface CampusLocationCardProps {
  locationState: UseCampusLocationResult;
}

/**
 * Claymorphism card for validating user GPS proximity to Kampus III UMM
 * via expo-location before enabling parking check-in submission.
 */
export function CampusLocationCard({ locationState }: CampusLocationCardProps) {
  const {
    location,
    distanceMeters,
    isWithinCampus,
    isSimulated,
    isLoading,
    error,
    verifyLocation,
    simulateCampusLocation,
  } = locationState;

  const badgeMeta = isWithinCampus
    ? {
        label: isSimulated ? 'Terverifikasi (Simulasi)' : 'Dalam Area UMM',
        bg: palette.successSoft,
        border: palette.successBorder,
        color: palette.success,
        icon: 'checkmark-circle' as const,
      }
    : error
      ? {
          label: 'Lokasi Belum Valid',
          bg: palette.dangerSoft,
          border: palette.dangerBorder,
          color: palette.danger,
          icon: 'alert-circle' as const,
        }
      : {
          label: 'Wajib Cek GPS',
          bg: palette.accentSoft,
          border: palette.accentBorder,
          color: palette.warning,
          icon: 'navigate-circle' as const,
        };

  return (
    <View style={[globalStyles.clayCard, { marginBottom: 14 }]}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 8,
          marginBottom: 12,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              backgroundColor: isWithinCampus ? palette.successSoft : palette.primarySoft,
              borderWidth: 1,
              borderColor: isWithinCampus ? palette.successBorder : palette.primaryBorder,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons
              name="location"
              size={19}
              color={isWithinCampus ? palette.success : palette.primary}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={globalStyles.title}>Validasi Lokasi Kampus UMM</Text>
            <Text style={globalStyles.subtitle}>
              Radius aktif {(CAMPUS_RADIUS_METERS / 1000).toFixed(1)} km dari{' '}
              {UMM_CAMPUS_COORDS.label}
            </Text>
          </View>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            backgroundColor: badgeMeta.bg,
            borderWidth: 1,
            borderColor: badgeMeta.border,
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: 999,
          }}
        >
          <Ionicons name={badgeMeta.icon} size={13} color={badgeMeta.color} />
          <Text style={{ fontSize: 10.5, fontWeight: '800', color: badgeMeta.color }}>
            {badgeMeta.label}
          </Text>
        </View>
      </View>

      <View style={[globalStyles.clayWell, { marginBottom: 12 }]}>
        {location ? (
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 11.5, color: palette.inkMuted, fontWeight: '600' }}>
                Koordinat GPS
              </Text>
              <Text style={{ fontSize: 12, color: palette.ink, fontWeight: '700' }}>
                {location.coords.latitude.toFixed(5)}, {location.coords.longitude.toFixed(5)}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 11.5, color: palette.inkMuted, fontWeight: '600' }}>
                Jarak ke UMM
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  color: isWithinCampus ? palette.success : palette.danger,
                }}
              >
                {formatDistance(distanceMeters)}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 11.5, color: palette.inkMuted, fontWeight: '600' }}>
                Akurasi Sinyal
              </Text>
              <Text style={{ fontSize: 12, color: palette.inkSecondary, fontWeight: '700' }}>
                {location.coords.accuracy ? `± ${Math.round(location.coords.accuracy)} m` : '-'}
              </Text>
            </View>
          </View>
        ) : (
          <Text style={{ fontSize: 12, color: palette.inkSecondary, lineHeight: 17 }}>
            Koordinat GPS belum diambil. Verifikasi posisi Anda di area {UMM_CAMPUS_COORDS.label} untuk membuka tombol Check-In.
          </Text>
        )}
      </View>

      {error ? (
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
          <Text style={{ fontSize: 12, fontWeight: '600', color: palette.danger }}>{error}</Text>
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <TouchableOpacity
          style={[
            globalStyles.clayButtonPrimary,
            { flex: 1, minWidth: 170 },
            isLoading && { opacity: 0.75 },
          ]}
          onPress={() => {
            void verifyLocation();
          }}
          disabled={isLoading}
          activeOpacity={0.85}
        >
          {isLoading ? (
            <>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text style={globalStyles.primaryButtonText}>Mengecek GPS...</Text>
            </>
          ) : (
            <>
              <Ionicons name="locate-outline" size={16} color="#FFFFFF" />
              <Text style={globalStyles.primaryButtonText}>
                {isWithinCampus ? 'Perbarui Lokasi GPS' : 'Cek Lokasi GPS Kampus'}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {!isWithinCampus ? (
          <TouchableOpacity
            style={globalStyles.clayButtonSecondary}
            onPress={simulateCampusLocation}
            disabled={isLoading}
            activeOpacity={0.85}
          >
            <Ionicons name="compass-outline" size={15} color={palette.primary} />
            <Text style={globalStyles.secondaryButtonText}>Simulasi UMM</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}
