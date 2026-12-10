import { useCallback, useState } from 'react';
import { Alert, Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';

export const MAX_DOCUMENT_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function formatFileSize(bytes?: number): string {
  if (bytes === undefined || bytes === null) return 'Ukuran tidak diketahui';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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

export interface UseMemberDocumentPickerResult {
  document: DocumentPicker.DocumentPickerAsset | null;
  isPicking: boolean;
  error: string | null;
  pickDocument: () => Promise<DocumentPicker.DocumentPickerAsset | null>;
  clearDocument: () => void;
}

/**
 * Custom hook encapsulating expo-document-picker selection, cancellation handling,
 * and file size validation for STNK / member subscription documents.
 */
export function useMemberDocumentPicker(): UseMemberDocumentPickerResult {
  const [document, setDocument] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [isPicking, setIsPicking] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const pickDocument = useCallback(async () => {
    if (isPicking) return null;
    setIsPicking(true);
    setError(null);

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        multiple: false,
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        return null;
      }

      const asset = result.assets?.[0];
      if (!asset) {
        setError('Berkas tidak ditemukan dari pemilih dokumen.');
        return null;
      }

      if (typeof asset.size === 'number' && asset.size > MAX_DOCUMENT_SIZE_BYTES) {
        const sizeMsg = `Ukuran berkas (${formatFileSize(asset.size)}) melebihi batas maksimal 5 MB.`;
        setError(sizeMsg);
        notifyAlert('Ukuran Berkas Terlalu Besar', sizeMsg);
        return null;
      }

      setDocument(asset);
      return asset;
    } catch (err) {
      const msg =
        err instanceof Error
          ? `Gagal memilih dokumen: ${err.message}`
          : 'Terjadi kesalahan saat membuka pengelola berkas.';
      setError(msg);
      notifyAlert('Gagal Memilih Berkas', msg);
      return null;
    } finally {
      setIsPicking(false);
    }
  }, [isPicking]);

  const clearDocument = useCallback(() => {
    setDocument(null);
    setError(null);
  }, []);

  return {
    document,
    isPicking,
    error,
    pickDocument,
    clearDocument,
  };
}
