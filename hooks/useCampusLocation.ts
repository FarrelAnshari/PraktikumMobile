import { useCallback, useState } from 'react';
import { Alert, Platform } from 'react-native';
import * as Location from 'expo-location';

export const UMM_CAMPUS_COORDS = {
  latitude: -7.9211,
  longitude: 112.5992,
  label: 'Kampus III UMM',
} as const;

export const CAMPUS_RADIUS_METERS = 1500;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Calculates great-circle distance between two GPS coordinates in meters
 * using the Haversine formula.
 */
export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const earthRadiusMeters = 6371000;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusMeters * c;
}

export function formatDistance(meters: number | null): string {
  if (meters === null) return '-';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

function notifyAlert(title: string, message: string) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.alert(`${title}\n\n${message}`);
    }
    return;
  }
  Alert.alert(title, message);
}

export interface UseCampusLocationResult {
  location: Location.LocationObject | null;
  distanceMeters: number | null;
  isWithinCampus: boolean;
  isSimulated: boolean;
  permissionStatus: Location.PermissionStatus | 'undetermined';
  isLoading: boolean;
  error: string | null;
  verifyLocation: () => Promise<boolean>;
  simulateCampusLocation: () => void;
  resetLocation: () => void;
}

/**
 * Custom hook encapsulating expo-location permission flow, GPS reading,
 * and Haversine geofence validation against UMM Kampus III.
 */
export function useCampusLocation(): UseCampusLocationResult {
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [distanceMeters, setDistanceMeters] = useState<number | null>(null);
  const [isWithinCampus, setIsWithinCampus] = useState<boolean>(false);
  const [isSimulated, setIsSimulated] = useState<boolean>(false);
  const [permissionStatus, setPermissionStatus] = useState<
    Location.PermissionStatus | 'undetermined'
  >('undetermined');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const verifyLocation = useCallback(async (): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    setIsSimulated(false);

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setPermissionStatus(status);

      if (status !== Location.PermissionStatus.GRANTED) {
        const deniedMsg =
          'Izin akses lokasi GPS ditolak. Aktifkan izin lokasi di pengaturan perangkat untuk memvalidasi area Kampus UMM.';
        setError(deniedMsg);
        setIsWithinCampus(false);
        notifyAlert('Izin Lokasi Ditolak', deniedMsg);
        return false;
      }

      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const dist = calculateDistanceMeters(
        currentLocation.coords.latitude,
        currentLocation.coords.longitude,
        UMM_CAMPUS_COORDS.latitude,
        UMM_CAMPUS_COORDS.longitude
      );

      const inside = dist <= CAMPUS_RADIUS_METERS;
      setLocation(currentLocation);
      setDistanceMeters(dist);
      setIsWithinCampus(inside);

      if (!inside) {
        setError(
          `Posisi Anda berjarak ${formatDistance(dist)} dari ${UMM_CAMPUS_COORDS.label} (maksimal radius ${(
            CAMPUS_RADIUS_METERS / 1000
          ).toFixed(1)} km).`
        );
      }

      return inside;
    } catch (err) {
      const msg =
        err instanceof Error
          ? `Gagal membaca GPS perangkat: ${err.message}`
          : 'Gagal mengambil koordinat GPS. Pastikan layanan lokasi aktif.';
      setError(msg);
      setIsWithinCampus(false);
      notifyAlert('Kesalahan Lokasi', msg);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const simulateCampusLocation = useCallback(() => {
    const simulatedLocation: Location.LocationObject = {
      coords: {
        latitude: UMM_CAMPUS_COORDS.latitude,
        longitude: UMM_CAMPUS_COORDS.longitude,
        altitude: 490,
        accuracy: 8,
        altitudeAccuracy: 5,
        heading: 0,
        speed: 0,
      },
      timestamp: Date.now(),
    };
    setLocation(simulatedLocation);
    setDistanceMeters(0);
    setIsWithinCampus(true);
    setIsSimulated(true);
    setPermissionStatus(Location.PermissionStatus.GRANTED);
    setError(null);
  }, []);

  const resetLocation = useCallback(() => {
    setLocation(null);
    setDistanceMeters(null);
    setIsWithinCampus(false);
    setIsSimulated(false);
    setError(null);
  }, []);

  return {
    location,
    distanceMeters,
    isWithinCampus,
    isSimulated,
    permissionStatus,
    isLoading,
    error,
    verifyLocation,
    simulateCampusLocation,
    resetLocation,
  };
}
