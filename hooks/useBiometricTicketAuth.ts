import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';

function notifyAlert(title: string, message: string) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.alert(`${title}\n\n${message}`);
    }
    return;
  }
  Alert.alert(title, message);
}

function mapBiometricError(errorCode?: string): string {
  switch (errorCode) {
    case 'user_cancel':
    case 'app_cancel':
    case 'system_cancel':
      return 'Verifikasi biometrik dibatalkan oleh pengguna.';
    case 'not_enrolled':
      return 'Belum ada sidik jari yang terdaftar di perangkat ini.';
    case 'not_available':
      return 'Sensor sidik jari tidak tersedia pada perangkat ini.';
    case 'lockout':
      return 'Sensor biometrik terkunci sementara karena terlalu banyak percobaan gagal.';
    default:
      return 'Verifikasi biometrik gagal. Silakan coba kembali.';
  }
}

export interface UseBiometricTicketAuthResult {
  isHardwareAvailable: boolean;
  isEnrolled: boolean;
  biometricLabel: string;
  isAuthenticated: boolean;
  isAuthenticating: boolean;
  verifiedAt: string | null;
  error: string | null;
  authenticate: () => Promise<boolean>;
  simulateWebAuth: () => void;
  lock: () => void;
}

/**
 * Custom hook encapsulating expo-local-authentication hardware checks,
 * biometric prompt execution, error mapping, and lock/unlock ticket state.
 */
export function useBiometricTicketAuth(): UseBiometricTicketAuthResult {
  const [isHardwareAvailable, setIsHardwareAvailable] = useState<boolean>(false);
  const [isEnrolled, setIsEnrolled] = useState<boolean>(false);
  const [biometricLabel, setBiometricLabel] = useState<string>('Sidik Jari');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);
  const [verifiedAt, setVerifiedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web') {
      setIsHardwareAvailable(false);
      setIsEnrolled(false);
      setBiometricLabel('Sidik Jari');
      return;
    }

    let mounted = true;
    const inspectHardware = async () => {
      try {
        const [hardware, enrolled] = await Promise.all([
          LocalAuthentication.hasHardwareAsync(),
          LocalAuthentication.isEnrolledAsync(),
        ]);

        if (!mounted) return;
        setIsHardwareAvailable(hardware);
        setIsEnrolled(enrolled);
        setBiometricLabel('Sidik Jari');
      } catch {
        // Biarkan nilai default jika pengecekan hardware gagal
      }
    };

    void inspectHardware();
    return () => {
      mounted = false;
    };
  }, []);

  const authenticate = useCallback(async (): Promise<boolean> => {
    if (isAuthenticating) return false;
    setError(null);

    if (Platform.OS === 'web') {
      const webMsg =
        'Sensor biometrik native hanya berjalan di perangkat Android/iOS (Expo Go). Gunakan tombol Simulasi Web di bawah untuk pratinjau.';
      setError(webMsg);
      return false;
    }

    setIsAuthenticating(true);
    try {
      const hardware = await LocalAuthentication.hasHardwareAsync();
      setIsHardwareAvailable(hardware);
      if (!hardware) {
        const msg = 'Perangkat ini tidak memiliki sensor sidik jari.';
        setError(msg);
        notifyAlert('Hardware Tidak Didukung', msg);
        return false;
      }

      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setIsEnrolled(enrolled);
      if (!enrolled) {
        const msg =
          'Sidik jari atau kunci layar belum diatur di perangkat Anda. Aktifkan di Pengaturan Keamanan terlebih dahulu.';
        setError(msg);
        notifyAlert('Sidik Jari Belum Terdaftar', msg);
        return false;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Verifikasi sidik jari untuk membuka barcode tiket keluar PARKIN',
        cancelLabel: 'Batal',
        fallbackLabel: 'Gunakan PIN Perangkat',
        disableDeviceFallback: false,
      });

      if (result.success) {
        setIsAuthenticated(true);
        setVerifiedAt(new Date().toISOString());
        setError(null);
        return true;
      }

      const errMsg = mapBiometricError(result.error);
      setError(errMsg);
      setIsAuthenticated(false);
      return false;
    } catch (err) {
      const msg =
        err instanceof Error
          ? `Terjadi kesalahan biometrik: ${err.message}`
          : 'Gagal menjalankan verifikasi biometrik.';
      setError(msg);
      setIsAuthenticated(false);
      return false;
    } finally {
      setIsAuthenticating(false);
    }
  }, [isAuthenticating]);

  const simulateWebAuth = useCallback(() => {
    if (Platform.OS !== 'web') return;
    setError(null);
    setIsAuthenticated(true);
    setVerifiedAt(new Date().toISOString());
  }, []);

  const lock = useCallback(() => {
    setIsAuthenticated(false);
    setVerifiedAt(null);
    setError(null);
  }, []);

  return {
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
  };
}
