export type ParkinNotificationCategory = 'occupancy' | 'reminder' | 'ticket' | 'info';

export type ParkinNotificationScreen =
  | '/(tabs)'
  | '/(tabs)/checkin'
  | '/(tabs)/vehicles'
  | '/(tabs)/notifications'
  | '/modal/ticket'
  | `/area/${string}`;

export interface ParkinNotificationPayload {
  screen?: ParkinNotificationScreen | string;
  areaId?: string;
  ticketCode?: string;
  plateNumber?: string;
  category?: ParkinNotificationCategory;
  [key: string]: unknown;
}

export interface ScheduledReminderSummary {
  id: string;
  title: string;
  body: string;
  triggerLabel: string;
  screen?: string;
}

export type PushRegistrationStatus =
  | 'idle'
  | 'granted'
  | 'denied'
  | 'simulator'
  | 'web'
  | 'error';

export interface PushRegistrationState {
  token: string | null;
  status: PushRegistrationStatus;
  message: string;
  projectId: string | null;
}

export type NotificationLifecycle = 'foreground' | 'background_tap' | 'cold_start';

export interface NotificationEventLog {
  id: string;
  lifecycle: NotificationLifecycle;
  title: string;
  body: string;
  targetRoute: string;
  payloadJson: string;
  timestamp: string;
}

export interface RemotePushSendResult {
  ok: boolean;
  ticketId?: string;
  message: string;
}
