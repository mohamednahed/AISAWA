import type { SupportedLang } from "../core/config.ts";
import type { NormalizedSeverity, SeverityCounts } from "../core/transformers.ts";
import type { ApiDownloadResult } from "./api-client.ts";
import type { FrontendUserSummary } from "./session.service.ts";

/**
 * Shared frontend TypeScript integration interfaces for Phase 4.
 * These define expected frontend port shapes ONLY — no concrete backend URLs,
 * query paths, or authentication mechanisms are assumed or invented here.
 */

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  hasMore: boolean;
  total?: number;
}

export type NotificationCategory = "critical" | "scan" | "resolved" | "system";

export type BackendNotificationType =
  | "audit_created"
  | "scope_verified"
  | "audit_started"
  | "audit_completed"
  | "audit_failed"
  | "audit_cancelled"
  | "ai_completed"
  | "ai_failed"
  | "account"
  | "system"
  | "report_ready";

export interface NotificationItem {
  id: string;
  category: NotificationCategory;
  eventType: BackendNotificationType;
  title: string;
  titleAr?: string;
  pillLabel: string;
  pillLabelAr?: string;
  description: string;
  descriptionAr?: string;
  targetSummary: string;
  classificationTag: string;
  classificationTagAr?: string;
  timestampLabel: string;
  timestampLabelAr?: string;
  createdAt?: string;
  isRead: boolean;
  reportId?: string;
  auditId?: string;
  actionTarget?: "report" | "progress" | "new-scan";
  actionLabel?: string;
  actionLabelAr?: string;
}

export interface NotificationsQuery {
  category?: "all" | NotificationCategory;
  unreadOnly?: boolean;
  search?: string;
  page?: number;
  limit?: number;
  signal?: AbortSignal;
}

export interface NotificationsListResponse extends PaginatedResult<NotificationItem> {
  unreadCount: number;
}

export interface NotificationsAdapter {
  listNotifications(query: NotificationsQuery): Promise<NotificationsListResponse>;
  markAsRead(notificationId: string, isRead: boolean): Promise<void>;
  markAllAsRead(): Promise<void>;
}

export type ChatDeliveryStatus = "sent" | "pending" | "failed";

export interface ChatMessageItem {
  id: string;
  clientMessageId?: string;
  role: "you" | "ai";
  textEn?: string;
  textAr?: string;
  textKey?: string;
  customText?: string;
  time: string;
  status?: ChatDeliveryStatus;
  errorMessage?: string;
}

export interface ChatThreadSummary {
  id: string;
  title: string;
  titleAr?: string;
  badge: string;
  reportId?: string;
  findingId?: string;
  isDemo?: boolean;
}

export interface SendChatMessagePayload {
  threadId: string;
  content: string;
  clientMessageId: string;
  lang: SupportedLang;
  reportId?: string;
  findingId?: string;
  signal?: AbortSignal;
}

export interface ChatAdapter {
  listThreads(signal?: AbortSignal): Promise<ChatThreadSummary[]>;
  createThread(context?: { title?: string; reportId?: string; findingId?: string }): Promise<ChatThreadSummary>;
  getMessages(threadId: string, signal?: AbortSignal): Promise<ChatMessageItem[]>;
  sendMessage(payload: SendChatMessagePayload): Promise<ChatMessageItem>;
  clearThread?(threadId: string): Promise<void>;
}

export type AttachmentOwnerScope = "audit" | "assistant";

export interface AttachmentRecord {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  ownerType: AttachmentOwnerScope;
  ownerId?: string;
  uploadedAt?: string;
}

export interface AttachmentsAdapter {
  listAttachments?(ownerType: AttachmentOwnerScope, ownerId: string, signal?: AbortSignal): Promise<AttachmentRecord[]>;
  uploadFiles(params: {
    files: File[];
    targetUrl?: string;
    snippet?: string;
    ownershipConfirmed: boolean;
    ownerType: AttachmentOwnerScope;
    ownerId?: string;
    signal?: AbortSignal;
    onUploadProgress?: (loaded: number, total: number) => void;
  }): Promise<{ scanId?: string; attachments: AttachmentRecord[] }>;
  deleteAttachment?(attachmentId: string): Promise<void>;
}

export interface DashboardActivityPoint {
  dateLabel: string;
  count: number;
}

export interface DashboardScanRow {
  id: string;
  target: string;
  status: "running" | "completed" | "critical" | "failed";
  date: string;
  reportId?: string;
  auditId?: string;
}

export interface DashboardReportRow {
  id: string;
  target: string;
  summary: string;
  summaryAr?: string;
  reportId?: string;
  findingId?: string;
}

export interface DashboardSummaryData {
  isLocalDemo: boolean;
  totalScans: number;
  completedScans: number;
  openFindings: number;
  criticalFindings: number;
  severityCounts: SeverityCounts;
  activityPoints: DashboardActivityPoint[];
  recentScans: DashboardScanRow[];
  recentReports: DashboardReportRow[];
}

export interface DashboardAdapter {
  getDashboardSummary(params?: { search?: string; signal?: AbortSignal }): Promise<DashboardSummaryData>;
}

export interface ReportCategoryCount {
  name: string;
  count: number;
  percentWidth: number;
}

export interface AuditFindingRecord {
  id: string;
  title: string;
  titleAr?: string;
  category: string;
  severity: NormalizedSeverity;
  subtitle: string;
  subtitleAr?: string;
  wrongCode: string;
  impactBody: string;
  impactBodyAr?: string;
  guidanceBody: string;
  guidanceBodyAr?: string;
  fixedCode: string;
  sourceCitation: string;
  sourceCitationAr?: string;
  aiInterpretation?: string | null;
}

export interface AuditReportSummary {
  id: string;
  target: string;
  completedDate: string;
  findingsCount: number;
  categoriesCount: number;
  score: number;
  severityCounts: SeverityCounts;
  categoryCounts: ReportCategoryCount[];
  findings: AuditFindingRecord[];
  isLocalDemo: boolean;
}

export interface ReportsAdapter {
  getReport(reportId: string, signal?: AbortSignal): Promise<AuditReportSummary>;
  getFinding?(findingId: string, signal?: AbortSignal): Promise<AuditFindingRecord>;
  downloadReportPdf?(reportId: string, signal?: AbortSignal): Promise<ApiDownloadResult>;
}

export interface HistoryAuditRow {
  id: string;
  target: string;
  date: string;
  type: "address" | "file";
  status: "running" | "completed" | "failed";
  findingsCount: number | null;
  criticalCount: number | null;
  reportId?: string;
  auditId?: string;
}

export interface HistorySummaryResponse extends PaginatedResult<HistoryAuditRow> {
  totalScans: number;
  thisMonth: number;
  completedCount: number;
  failedCount: number;
}

export interface HistoryAdapter {
  listHistory(params: {
    search?: string;
    status?: "all" | "running" | "completed" | "failed";
    page?: number;
    limit?: number;
    signal?: AbortSignal;
  }): Promise<HistorySummaryResponse>;
}

export interface UserProfileData {
  id: string;
  name: string;
  email: string;
}

export interface NotificationPrefsData {
  emailOnScanFinish: boolean;
  emailOnCritical: boolean;
}

export interface SettingsAdapter {
  getProfile(signal?: AbortSignal): Promise<UserProfileData & NotificationPrefsData>;
  updateProfile(payload: { name: string; email: string }): Promise<UserProfileData>;
  updateNotificationPrefs(payload: NotificationPrefsData): Promise<NotificationPrefsData>;
}

export interface AuthAdapter {
  login(payload: { email: string; password: string; rememberMe?: boolean }): Promise<FrontendUserSummary>;
  signup(payload: {
    name: string;
    email: string;
    password: string;
  }): Promise<{ user: FrontendUserSummary | null; requiresVerification?: boolean }>;
  getCurrentSession?(signal?: AbortSignal): Promise<FrontendUserSummary | null>;
  logout?(): Promise<void>;
  requestPasswordReset?(email: string): Promise<void>;
}

export type AuditRunStatus = "running" | "completed" | "failed" | "cancelled";

export interface AuditProgressStage {
  label: string;
  labelAr?: string;
  done: boolean;
}

export interface AuditProgressLogEntry {
  time: string;
  message: string;
  messageAr?: string;
}

export interface AuditProgressData {
  auditId: string;
  target: string;
  status: AuditRunStatus;
  overallPercent: number;
  elapsedLabel: string;
  markedCount: number;
  stages: AuditProgressStage[];
  logs: AuditProgressLogEntry[];
  reportId?: string;
}

export interface AuditProgressAdapter {
  getAuditProgress(auditId: string, signal?: AbortSignal): Promise<AuditProgressData>;
  cancelAudit?(auditId: string): Promise<void>;
}
