import type { AppNotification, AppNotificationType, NotificationAttachment } from "../types";
import { mapParentNotificationType } from "./notificationCategory";

export interface ParentNotificationResponseRow {
  id: number;
  title: string;
  body: string;
  type: AppNotificationType;
  is_read: boolean;
  created_at: string;
  publicationId?: number | null;
  evaluationId?: number | null;
  dedupeKey?: string | null;
  invalidationDomain?: string | null;
  invalidationChildId?: string | null;
}

export function mapParentNotificationResponse(
  row: ParentNotificationResponseRow,
  parentId: string,
  attachments: NotificationAttachment[] = [],
): AppNotification {
  return {
    id: String(row.id),
    parentId,
    title: row.title,
    message: row.body,
    type: mapParentNotificationType({
      type: row.type,
      title: row.title,
      message: row.body,
      publicationId: row.publicationId,
      evaluationId: row.evaluationId,
      dedupeKey: row.dedupeKey,
    }),
    read: row.is_read,
    createdAt: row.created_at,
    deepLink: undefined,
    attachments,
    dataInvalidationId: row.invalidationDomain
      ? row.dedupeKey ?? undefined
      : undefined,
    dataInvalidationDomain: row.invalidationDomain ?? undefined,
    dataInvalidationEntityIds: row.invalidationChildId ? [row.invalidationChildId] : undefined,
  };
}
