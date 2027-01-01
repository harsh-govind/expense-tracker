export type NotificationKindName = "BUDGET" | "BILL" | "CARD";

export interface NotificationInput {
  kind: NotificationKindName;
  key: string;
  title: string;
  body: string;
  href: string;
}

export interface NotificationView extends Omit<NotificationInput, "key"> {
  id: string;
  isUnread: boolean;
  createdAt: string;
}

export interface NotificationChoices {
  budgets: boolean;
  bills: boolean;
  cards: boolean;
}

export interface NotificationInboxProps {
  notifications: NotificationView[];
}

export interface NotificationPreferencesProps {
  choices: NotificationChoices;
  appId: string | null;
  userId: string;
}

export interface PushSettingsProps {
  appId: string | null;
  userId: string;
}

export interface PushSessionProps {
  appId: string;
  userId: string;
}
