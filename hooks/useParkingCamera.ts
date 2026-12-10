import { useCallback, useRef, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';

function notifyAlert(title: string, message: string) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.alert(`${title}\n\n${message}`);
    }
    return;
  }
  Alert.alert(title, message);
}

export interface UseParkingCameraResult {
  cameraRef: React.RefObject<CameraView | null>;
  permissionGranted: boolean;
  facing: CameraType;
  isCameraOpen: boolean;
  isCapturing: boolean;
  photoUri: string | null;
  capturedAt: string | null;
  pillarNote: string;
  error: string | null;
  setPillarNote: (note: string) => void;
  openCamera: () => Promise<boolean>;
  closeCamera: () => void;
  toggleFacing: () => void;
  capturePhoto: () => Promise<void>;
  clearPhoto: () => void;
}

/**
 * Custom hook encapsulating expo-camera permissions, CameraView ref capture,
 * facing toggle, and safe photo reminder state.
 */
export function useParkingCamera(): UseParkingCameraResult {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView | null>(null);

  const [facing, setFacing] = useState<CameraType>('back');
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [capturedAt, setCapturedAt] = useState<string | null>(null);
  const [pillarNote, setPillarNote] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const openCamera = useCallback(async (): Promise<boolean> => {
    setError(null);
    try {
      if (permission?.granted) {
        setIsCameraOpen(true);
        return true;
      }

      const response = await requestPermission();
      if (!response.granted) {
        const deniedMsg =
          'Izin kamera ditolak. Berikan akses kamera di pengaturan perangkat untuk memfoto posisi parkir Anda.';
        setError(deniedMsg);
        notifyAlert('Izin Kamera Ditolak', deniedMsg);
        return false;
      }

      setIsCameraOpen(true);
      return true;
    } catch (err) {
      const msg =
        err instanceof Error
          ? `Gagal membuka kamera: ${err.message}`
          : 'Kamera tidak dapat diakses pada perangkat ini.';
      setError(msg);
      notifyAlert('Kamera Tidak Tersedia', msg);
      return false;
    }
  }, [permission?.granted, requestPermission]);

  const closeCamera = useCallback(() => {
    setIsCameraOpen(false);
  }, []);

  const toggleFacing = useCallback(() => {
    setFacing((prev) => (prev === 'back' ? 'front' : 'back'));
  }, []);

  const capturePhoto = useCallback(async () => {
    if (!cameraRef.current || isCapturing) return;
    setIsCapturing(true);
    setError(null);

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.75,
      });

      if (photo?.uri) {
        setPhotoUri(photo.uri);
        setCapturedAt(new Date().toISOString());
        setIsCameraOpen(false);
      } else {
        setError('Gambar tidak berhasil direkam oleh kamera.');
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? `Gagal mengambil foto: ${err.message}`
          : 'Terjadi kesalahan saat memotret area parkir.';
      setError(msg);
      notifyAlert('Gagal Memotret', msg);
    } finally {
      setIsCapturing(false);
    }
  }, [isCapturing]);

  const clearPhoto = useCallback(() => {
    setPhotoUri(null);
    setCapturedAt(null);
    setError(null);
  }, []);

  return {
    cameraRef,
    permissionGranted: Boolean(permission?.granted),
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
  };
}
