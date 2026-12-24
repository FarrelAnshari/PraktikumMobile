import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';

import type {
  ParkinNotificationPayload,
  PushRegistrationState,
  RemotePushSendResult,
  ScheduledReminderSummary,
} from '../types/notification';

export const PARKIN_ANDROID_CHANNEL_ID = 'parkin-alerts';
export const PARKIN_ANDROID_CHANNEL_NAME = 'Peringatan Parkir PARKIN';

const ALLOWED_STATIC_ROUTES = new Set<string>([
  '/(tabs)',
  '/(tabs)/checkin',
  '/(tabs)/vehicles',
  '/(tabs)/notifications',
  '/modal/ticket',
]);

let handlerConfigured = false;

/**
 * Configures foreground notification presentation using Expo SDK 58
 * non-deprecated NotificationBehavior flags (shouldShowBanner & shouldShowList).
 */
export function configureForegroundNotificationHandler(): void {
  if (handlerConfigured || Platform.OS === 'web') {
    return;
  }

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      priority: Notifications.AndroidNotificationPriority.HIGH,
    }),
  });

  handlerConfigured = true;
}

/**
 * Creates or updates the high-priority Android notification channel (API 26+).
 */
export async function setupAndroidNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }

  await Notifications.setNotificationChannelAsync(PARKIN_ANDROID_CHANNEL_ID, {
    name: PARKIN_ANDROID_CHANNEL_NAME,
    description: 'Notifikasi ketersediaan slot, pengingat parkir, dan tiket keluar PARKIN.',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#1B4D3E',
    sound: 'default',
  });
}

/**
 * Checks existing OS notification permission and requests it if not yet granted.
 */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === 'granted';
}

export interface LocalNotificationRequest {
  title: string;
  body: string;
  data?: ParkinNotificationPayload;
}

/**
 * Triggers an immediate local notification (trigger: null).
 */
export async function sendInstantParkinNotification(
  request: LocalNotificationRequest
): Promise<string> {
  if (Platform.OS === 'web') {
    throw new Error('Notifikasi lokal native hanya tersedia pada perangkat Android/iOS.');
  }

  await setupAndroidNotificationChannel();
  const granted = await ensureNotificationPermission();
  if (!granted) {
    throw new Error(
      'Izin notifikasi ditolak. Aktifkan izin notifikasi di pengaturan perangkat Anda.'
    );
  }

  return Notifications.scheduleNotificationAsync({
    content: {
      title: request.title,
      body: request.body,
      sound: 'default',
      data: request.data ?? {},
    },
    trigger: null,
  });
}

export interface DelayedReminderRequest extends LocalNotificationRequest {
  seconds: number;
}

/**
 * Schedules a one-shot delayed local notification using TIME_INTERVAL trigger.
 */
export async function scheduleDelayedParkinReminder(
  request: DelayedReminderRequest
): Promise<string> {
  if (Platform.OS === 'web') {
    throw new Error('Penjadwalan notifikasi lokal hanya tersedia pada perangkat Android/iOS.');
  }

  await setupAndroidNotificationChannel();
  const granted = await ensureNotificationPermission();
  if (!granted) {
    throw new Error(
      'Izin notifikasi ditolak. Aktifkan izin notifikasi di pengaturan perangkat Anda.'
    );
  }

  const safeSeconds = Math.max(1, Math.round(request.seconds));

  return Notifications.scheduleNotificationAsync({
    content: {
      title: request.title,
      body: request.body,
      sound: 'default',
      data: request.data ?? {},
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: safeSeconds,
      repeats: false,
      channelId: PARKIN_ANDROID_CHANNEL_ID,
    },
  });
}

export interface DailyReminderRequest extends LocalNotificationRequest {
  hour: number;
  minute: number;
}

/**
 * Schedules a repeating daily local reminder using DAILY trigger.
 * Note: In Expo SDK 58 (expo-notifications ~58.1.x), DailyTriggerInput does not
 * accept a `repeats` field because DAILY triggers repeat inherently.
 */
export async function scheduleDailyParkinReminder(
  request: DailyReminderRequest
): Promise<string> {
  if (Platform.OS === 'web') {
    throw new Error('Penjadwalan pengingat harian hanya tersedia pada perangkat Android/iOS.');
  }

  await setupAndroidNotificationChannel();
  const granted = await ensureNotificationPermission();
  if (!granted) {
    throw new Error(
      'Izin notifikasi ditolak. Aktifkan izin notifikasi di pengaturan perangkat Anda.'
    );
  }

  const safeHour = Math.min(23, Math.max(0, Math.floor(request.hour)));
  const safeMinute = Math.min(59, Math.max(0, Math.floor(request.minute)));

  return Notifications.scheduleNotificationAsync({
    content: {
      title: request.title,
      body: request.body,
      sound: 'default',
      data: request.data ?? {},
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: safeHour,
      minute: safeMinute,
      channelId: PARKIN_ANDROID_CHANNEL_ID,
    },
  });
}

/**
 * Cancels only the specified scheduled notification ID without affecting others.
 */
export async function cancelSpecificParkinReminder(notificationId: string): Promise<void> {
  if (Platform.OS === 'web' || !notificationId) {
    return;
  }

  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

/**
 * Cancels all pending scheduled notifications and clears delivered tray notifications.
 */
export async function clearAllParkinReminders(): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }

  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
}

function formatTriggerLabel(trigger: Notifications.NotificationRequest['trigger']): string {
  if (!trigger) {
    return 'Instan';
  }

  if ('type' in trigger) {
    if (trigger.type === 'daily' && 'hour' in trigger && 'minute' in trigger) {
      const hh = String(trigger.hour).padStart(2, '0');
      const mm = String(trigger.minute).padStart(2, '0');
      return `Harian ${hh}:${mm}`;
    }

    if (trigger.type === 'timeInterval' && 'seconds' in trigger) {
      return `Interval ${Math.round(Number(trigger.seconds))} dtk`;
    }

    if (trigger.type === 'date' && 'value' in trigger) {
      return new Date(Number(trigger.value)).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      });
    }
  }

  return 'Terjadwal';
}

/**
 * Returns formatted summaries of all pending scheduled notifications.
 */
export async function listScheduledParkinReminders(): Promise<ScheduledReminderSummary[]> {
  if (Platform.OS === 'web') {
    return [];
  }

  const requests = await Notifications.getAllScheduledNotificationsAsync();
  return requests.map((item) => {
    const rawData = item.content.data as Record<string, unknown> | undefined;
    const screen = typeof rawData?.screen === 'string' ? rawData.screen : undefined;

    return {
      id: item.identifier,
      title: item.content.title ?? 'Pengingat PARKIN',
      body: item.content.body ?? '',
      triggerLabel: formatTriggerLabel(item.trigger),
      screen,
    };
  });
}

function extractEasProjectId(): string | null {
  const fromExpoConfig = Constants.expoConfig?.extra?.eas?.projectId;
  if (typeof fromExpoConfig === 'string' && fromExpoConfig.trim().length > 0) {
    return fromExpoConfig.trim();
  }

  const fromEasConfig = Constants.easConfig?.projectId;
  if (typeof fromEasConfig === 'string' && fromEasConfig.trim().length > 0) {
    return fromEasConfig.trim();
  }

  return null;
}

/**
 * Validates physical device, sets up Android notification channel, requests
 * permission, and fetches the unique ExponentPushToken for FCM v1 remote pushes.
 */
export async function registerForParkinPushToken(): Promise<PushRegistrationState> {
  const projectId = extractEasProjectId();

  if (Platform.OS === 'web') {
    return {
      token: null,
      status: 'web',
      message:
        'Push token hanya tersedia di aplikasi Android/iOS (Expo Development Build).',
      projectId,
    };
  }

  if (!Device.isDevice) {
    return {
      token: null,
      status: 'simulator',
      message:
        'Gunakan perangkat Android/iOS fisik untuk mendapatkan ExponentPushToken yang valid.',
      projectId,
    };
  }

  try {
    await setupAndroidNotificationChannel();
    const granted = await ensureNotificationPermission();

    if (!granted) {
      return {
        token: null,
        status: 'denied',
        message:
          'Izin notifikasi ditolak. Aktifkan izin notifikasi pada pengaturan perangkat.',
        projectId,
      };
    }

    const tokenResponse = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );

    return {
      token: tokenResponse.data,
      status: 'granted',
      message: 'Token perangkat berhasil didaftarkan untuk layanan push Expo (FCM v1).',
      projectId,
    };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Gagal mengambil token push perangkat.';
    const needsProjectId =
      rawMsg.toLowerCase().includes('projectid') ||
      rawMsg.toLowerCase().includes('project id');

    return {
      token: null,
      status: 'error',
      message: needsProjectId
        ? 'EAS projectId belum ditemukan di app.json. Jalankan `eas init` terlebih dahulu lalu bangun Development Build APK.'
        : `Gagal mendaftarkan token push: ${rawMsg}`,
      projectId,
    };
  }
}

export interface RemotePushApiRequest {
  to: string;
  title: string;
  body: string;
  data?: ParkinNotificationPayload;
}

/**
 * Sends a test remote push message through Expo Push HTTP API (exp.host).
 */
export async function sendExpoPushNotificationViaApi(
  request: RemotePushApiRequest
): Promise<RemotePushSendResult> {
  const targetToken = request.to.trim();
  if (!targetToken.startsWith('ExponentPushToken[')) {
    return {
      ok: false,
      message: 'Format ExponentPushToken tidak valid. Ambil token dari perangkat fisik terlebih dahulu.',
    };
  }

  try {
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: targetToken,
        title: request.title,
        body: request.body,
        sound: 'default',
        channelId: PARKIN_ANDROID_CHANNEL_ID,
        data: request.data ?? {},
      }),
    });

    const json = (await response.json()) as {
      data?: { status?: string; id?: string; message?: string };
      errors?: Array<{ message?: string }>;
    };

    if (!response.ok) {
      const apiErr = json.errors?.[0]?.message || `HTTP ${response.status}`;
      return {
        ok: false,
        message: `Gagal mengirim push melalui Expo API: ${apiErr}`,
      };
    }

    if (json.data?.status === 'error') {
      return {
        ok: false,
        message: json.data.message || 'Expo Push API mengembalikan status error.',
      };
    }

    return {
      ok: true,
      ticketId: json.data?.id,
      message: 'Pesan push berhasil dikirim ke layanan Expo Push (FCM v1).',
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? `Kesalahan jaringan saat mengirim push: ${err.message}`
          : 'Tidak dapat menghubungi Expo Push API.',
    };
  }
}

/**
 * Resolves a notification data payload into a safe PARKIN Expo Router destination.
 * Falls back to '/(tabs)' when no valid route is provided.
 */
export function resolveParkinNotificationRoute(
  rawData: Record<string, unknown> | undefined
): string {
  if (!rawData) {
    return '/(tabs)';
  }

  const rawScreen = typeof rawData.screen === 'string' ? rawData.screen.trim() : '';
  const rawAreaId = typeof rawData.areaId === 'string' ? rawData.areaId.trim() : '';

  if (rawScreen && ALLOWED_STATIC_ROUTES.has(rawScreen)) {
    return rawScreen;
  }

  if (rawScreen.startsWith('/area/')) {
    const idSegment = rawScreen.slice('/area/'.length).trim();
    if (/^[a-zA-Z0-9_-]+$/.test(idSegment)) {
      return `/area/${idSegment}`;
    }
  }

  if (rawAreaId && /^[a-zA-Z0-9_-]+$/.test(rawAreaId)) {
    return `/area/${rawAreaId}`;
  }

  if (rawScreen === '/ticket' || typeof rawData.ticketCode === 'string') {
    return '/modal/ticket';
  }

  return '/(tabs)';
}
