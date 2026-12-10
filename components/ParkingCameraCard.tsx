import React from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CameraView } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';

import type { UseParkingCameraResult } from '../hooks/useParkingCamera';
import { globalStyles, palette } from '../styles';
import { formatTanggalWaktu } from '../utils/helpers';

interface ParkingCameraCardProps {
  cameraState: UseParkingCameraResult;
}

/**
 * Claymorphism card and fullscreen CameraView modal allowing students to capture
 * a photo of their parking pillar or bay as a visual position reminder.
 */
export function ParkingCameraCard({ cameraState }: ParkingCameraCardProps) {
  const {
    cameraRef,
    facing,
    isCameraOpen,
    isCapturing,
    photoUri,
    capturedAt,
    pillarNote,
    error,
    setPillarNote,
    openCamera,
    closeCamera,
    toggleFacing,
    capturePhoto,
    clearPhoto,
  } = cameraState;

  return (
    <>
      <View style={[globalStyles.clayCard, { marginBottom: 14 }]}>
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
            <Ionicons name="camera" size={19} color={palette.warning} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={globalStyles.title}>Pengingat Posisi Parkir</Text>
            <Text style={globalStyles.subtitle}>
              Foto nomor pilar atau patokan area parkir kendaraan Anda
            </Text>
          </View>
        </View>

        <Text
          style={{
            fontSize: 12,
            fontWeight: '700',
            color: palette.inkSecondary,
            marginBottom: 6,
          }}
        >
          Catatan Pilar / Patokan (Opsional)
        </Text>
        <TextInput
          style={[globalStyles.input, { marginBottom: 12 }]}
          placeholder="Contoh: Pilar B-04 Dekat Tangga GKB"
          placeholderTextColor={palette.inkMuted}
          value={pillarNote}
          onChangeText={setPillarNote}
        />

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

        {photoUri ? (
          <View style={[globalStyles.clayWell, { gap: 10 }]}>
            <Image
              source={{ uri: photoUri }}
              style={{
                width: '100%',
                height: 190,
                borderRadius: 12,
                backgroundColor: palette.surfaceMuted,
              }}
              resizeMode="cover"
            />

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: palette.ink }}>
                  {pillarNote.trim() || 'Foto Lokasi Parkir Tersimpan'}
                </Text>
                {capturedAt ? (
                  <Text style={{ fontSize: 11, color: palette.inkMuted, marginTop: 2 }}>
                    Diambil: {formatTanggalWaktu(new Date(capturedAt))}
                  </Text>
                ) : null}
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                style={[globalStyles.clayButtonSecondary, { flex: 1 }]}
                onPress={() => {
                  void openCamera();
                }}
                activeOpacity={0.85}
              >
                <Ionicons name="camera-outline" size={15} color={palette.primary} />
                <Text style={globalStyles.secondaryButtonText}>Foto Ulang</Text>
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
                onPress={clearPhoto}
                activeOpacity={0.85}
              >
                <Ionicons name="trash-outline" size={15} color={palette.danger} />
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: palette.danger }}>
                  Hapus
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={[globalStyles.clayWell, { alignItems: 'center', paddingVertical: 18, gap: 10 }]}>
            <Ionicons name="images-outline" size={28} color={palette.inkMuted} />
            <Text
              style={{
                fontSize: 12,
                color: palette.inkSecondary,
                textAlign: 'center',
                lineHeight: 17,
              }}
            >
              Belum ada foto pengingat. Ambil foto pilar atau baris parkir agar mudah ditemukan saat pulang.
            </Text>
            <TouchableOpacity
              style={[globalStyles.clayButtonPrimary, { width: '100%' }]}
              onPress={() => {
                void openCamera();
              }}
              activeOpacity={0.85}
            >
              <Ionicons name="camera-outline" size={16} color="#FFFFFF" />
              <Text style={globalStyles.primaryButtonText}>Buka Kamera &amp; Foto Pilar</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <Modal
        visible={isCameraOpen}
        animationType="slide"
        onRequestClose={closeCamera}
      >
        <View style={{ flex: 1, backgroundColor: '#111614' }}>
          <CameraView
            ref={cameraRef}
            style={{ flex: 1 }}
            facing={facing}
          />

          <View
            style={[
              StyleSheet.absoluteFill,
              { justifyContent: 'space-between', padding: 20, paddingTop: 44 },
            ]}
            pointerEvents="box-none"
          >
            {/* Top Controls */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <TouchableOpacity
                onPress={closeCamera}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  backgroundColor: 'rgba(24, 32, 30, 0.78)',
                  paddingHorizontal: 14,
                  paddingVertical: 9,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.2)',
                }}
              >
                <Ionicons name="close" size={18} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>Tutup</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={toggleFacing}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  backgroundColor: 'rgba(24, 32, 30, 0.78)',
                  paddingHorizontal: 14,
                  paddingVertical: 9,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.2)',
                }}
              >
                <Ionicons name="camera-reverse-outline" size={18} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>
                  {facing === 'back' ? 'Belakang' : 'Depan'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Bottom Shutter Controls */}
            <View style={{ alignItems: 'center', paddingBottom: 20, gap: 12 }}>
              <View
                style={{
                  backgroundColor: 'rgba(24, 32, 30, 0.72)',
                  paddingHorizontal: 14,
                  paddingVertical: 6,
                  borderRadius: 999,
                }}
              >
                <Text style={{ color: '#F3F1EC', fontSize: 12, fontWeight: '600' }}>
                  Arahkan kamera ke nomor pilar atau area parkir
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => {
                  void capturePhoto();
                }}
                disabled={isCapturing}
                activeOpacity={0.85}
                style={{
                  width: 74,
                  height: 74,
                  borderRadius: 37,
                  backgroundColor: '#FFFFFF',
                  borderWidth: 4,
                  borderColor: palette.accent,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {isCapturing ? (
                  <ActivityIndicator size="small" color={palette.primary} />
                ) : (
                  <View
                    style={{
                      width: 54,
                      height: 54,
                      borderRadius: 27,
                      backgroundColor: palette.primary,
                    }}
                  />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
