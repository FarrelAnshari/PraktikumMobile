import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useRootNavigationState, useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';

import {
  cancelSpecificParkinReminder,
  clearAllParkinReminders,
  configureForegroundNotificationHandler,
  listScheduledParkinReminders,
  registerForParkinPushToken,
  resolveParkinNotificationRoute,
  scheduleDailyParkinReminder,
  scheduleDelayedParkinReminder,
  sendExpoPushNotificationViaApi,
  sendInstantParkinNotification,
  type DailyReminderRequest,
  type DelayedReminderRequest,
  type LocalNotificationRequest,
  type RemotePushApiRequest,
} from '../lib/notificationService';
import type {
  NotificationEventLog,
  NotificationLifecycle,
  PushRegistrationState,
  RemotePushSendResult,
  ScheduledReminderSummary,
} from '../types/notification';
import { useAuth } from './AuthContext';

configureForegroundNotificationHandler();

const INITIAL_REGISTRATION: PushRegistrationState = {
  token: null,
  status: 'idle',
  message: 'Tekan tombol Ambil Token untuk mendaftarkan perangkat ke layanan push Expo.',
  projectId: null,
};

export interface NotificationContextType {
  registration: PushRegistrationState;
  isRegistering: boolean;
  scheduledReminders: ScheduledReminderSummary[];
  isBusy: boolean;
  logs: NotificationEventLog[];
  lastRoute: string | null;
  registerPushToken: () => Promise<PushRegistrationState>;
  refreshScheduled: () => Promise<void>;
  triggerInstantAlert: (request: LocalNotificationRequest) => Promise<string>;
  triggerDelayedReminder: (request: DelayedReminderRequest) => Promise<string>;
  triggerDailyReminder: (request: DailyReminderRequest) => Promise<string>;
  cancelReminder: (notificationId: string) => Promise<void>;
  clearAllReminders: () => Promise<void>;
  sendRemotePushTest: (request: RemotePushApiRequest) => Promise<RemotePushSendResult>;
  clearLogs: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

function formatLogEntry(
  lifecycle: NotificationLifecycle,
  notification: Notifications.Notification
): NotificationEventLog {
  const rawData = notification.request.content.data as Record<string, unknown> | undefined;
  const targetRoute = resolveParkinNotificationRoute(rawData);

  return {
    id: `${lifecycle}-${notification.request.identifier}-${Date.now()}`,
    lifecycle,
    title: notification.request.content.title ?? 'Notifikasi PARKIN',
    body: notification.request.content.body ?? '',
    targetRoute,
    payloadJson: JSON.stringify(rawData ?? {}),
    timestamp: new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
  };
}

/**
 * Global provider managing Expo push token registration, scheduled reminder state,
 * foreground/background/cold-start listeners, and safe in-app route dispatching.
 */
export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();
  const { session, isLoading: authLoading } = useAuth();

  const [registration, setRegistration] = useState<PushRegistrationState>(INITIAL_REGISTRATION);
  const [isRegistering, setIsRegistering] = useState<boolean>(false);
  const [scheduledReminders, setScheduledReminders] = useState<ScheduledReminderSummary[]>([]);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [logs, setLogs] = useState<NotificationEventLog[]>([]);
  const [pendingRoute, setPendingRoute] = useState<string | null>(null);
  const [lastRoute, setLastRoute] = useState<string | null>(null);

  const handledResponseIds = useRef<Set<string>>(new Set());

  const appendLog = useCallback((entry: NotificationEventLog) => {
    setLogs((prev) => [entry, ...prev].slice(0, 20));
  }, []);

  const refreshScheduled = useCallback(async () => {
    try {
      const items = await listScheduledParkinReminders();
      setScheduledReminders(items);
    } catch {
      // Abaikan jika platform tidak mendukung pembacaan jadwal lokal
    }
  }, []);

  const handleNotificationResponse = useCallback(
    (lifecycle: 'background_tap' | 'cold_start', response: Notifications.NotificationResponse) => {
      const responseId = response.notification.request.identifier;
      const dedupeKey = `${lifecycle}:${responseId}`;

      if (handledResponseIds.current.has(dedupeKey)) {
        return;
      }
      handledResponseIds.current.add(dedupeKey);

      const entry = formatLogEntry(lifecycle, response.notification);
      appendLog(entry);
      setLastRoute(entry.targetRoute);
      setPendingRoute(entry.targetRoute);
    },
    [appendLog]
  );

  // Register lifecycle listeners: foreground arrival, tap response, and cold-start launch
  useEffect(() => {
    if (Platform.OS === 'web') {
      return;
    }

    void refreshScheduled();

    let isMounted = true;

    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (!isMounted || !response) return;
        handleNotificationResponse('cold_start', response);
      })
      .catch(() => {
        // Abaikan jika tidak ada response cold-start
      });

    const receivedSubscription = Notifications.addNotificationReceivedListener((notification) => {
      const entry = formatLogEntry('foreground', notification);
      appendLog(entry);
      void refreshScheduled();
    });

    const responseSubscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        handleNotificationResponse('background_tap', response);
      }
    );

    return () => {
      isMounted = false;
      receivedSubscription.remove();
      responseSubscription.remove();
    };
  }, [appendLog, handleNotificationResponse, refreshScheduled]);

  // Dispatch queued notification routes only once Auth Guard & Root Navigator are ready
  useEffect(() => {
    if (!pendingRoute || authLoading || !session || !rootNavigationState?.key) {
      return;
    }

    const destination = pendingRoute;
    setPendingRoute(null);
    router.push(destination as never);
  }, [pendingRoute, authLoading, session, rootNavigationState?.key, router]);

  const registerPushToken = useCallback(async (): Promise<PushRegistrationState> => {
    setIsRegistering(true);
    try {
      const next = await registerForParkinPushToken();
      setRegistration(next);
      return next;
    } finally {
      setIsRegistering(false);
    }
  }, []);

  const triggerInstantAlert = useCallback(
    async (request: LocalNotificationRequest): Promise<string> => {
      setIsBusy(true);
      try {
        const id = await sendInstantParkinNotification(request);
        await refreshScheduled();
        return id;
      } finally {
        setIsBusy(false);
      }
    },
    [refreshScheduled]
  );

  const triggerDelayedReminder = useCallback(
    async (request: DelayedReminderRequest): Promise<string> => {
      setIsBusy(true);
      try {
        const id = await scheduleDelayedParkinReminder(request);
        await refreshScheduled();
        return id;
      } finally {
        setIsBusy(false);
      }
    },
    [refreshScheduled]
  );

  const triggerDailyReminder = useCallback(
    async (request: DailyReminderRequest): Promise<string> => {
      setIsBusy(true);
      try {
        const id = await scheduleDailyParkinReminder(request);
        await refreshScheduled();
        return id;
      } finally {
        setIsBusy(false);
      }
    },
    [refreshScheduled]
  );

  const cancelReminder = useCallback(
    async (notificationId: string): Promise<void> => {
      setIsBusy(true);
      try {
        await cancelSpecificParkinReminder(notificationId);
        await refreshScheduled();
      } finally {
        setIsBusy(false);
      }
    },
    [refreshScheduled]
  );

  const clearAllReminders = useCallback(async (): Promise<void> => {
    setIsBusy(true);
    try {
      await clearAllParkinReminders();
      await refreshScheduled();
    } finally {
      setIsBusy(false);
    }
  }, [refreshScheduled]);

  const sendRemotePushTest = useCallback(
    async (request: RemotePushApiRequest): Promise<RemotePushSendResult> => {
      setIsBusy(true);
      try {
        return await sendExpoPushNotificationViaApi(request);
      } finally {
        setIsBusy(false);
      }
    },
    []
  );

  const clearLogs = useCallback(() => {
    setLogs([]);
    setLastRoute(null);
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        registration,
        isRegistering,
        scheduledReminders,
        isBusy,
        logs,
        lastRoute,
        registerPushToken,
        refreshScheduled,
        triggerInstantAlert,
        triggerDelayedReminder,
        triggerDailyReminder,
        cancelReminder,
        clearAllReminders,
        sendRemotePushTest,
        clearLogs,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

/**
 * Hook to access global PARKIN notification state and actions.
 */
export function useNotifications(): NotificationContextType {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications harus digunakan di dalam NotificationProvider.');
  }
  return context;
}
