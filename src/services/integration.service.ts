import {
  API_INTEGRATION_CONFIG,
  type ContractStatus,
  type FeatureIntegrationKey,
  type RuntimeDataMode,
} from "../core/config.ts";
import { ApiClientError } from "./api-client.ts";

export interface FeatureIntegrationRecord {
  readonly feature: FeatureIntegrationKey;
  readonly contractStatus: ContractStatus;
  readonly runtimeMode: RuntimeDataMode;
  readonly requiresAuth: boolean;
  readonly allowSilentDemoFallbackOnApiFailure: false;
  readonly pendingItems: readonly string[];
}

export const FEATURE_INTEGRATION_REGISTRY: Record<
  FeatureIntegrationKey,
  FeatureIntegrationRecord
> = {
  auth: {
    feature: "auth",
    contractStatus: "PENDING_BACKEND_CONTRACT",
    runtimeMode: "local-demo",
    requiresAuth: false,
    allowSilentDemoFallbackOnApiFailure: false,
    pendingItems: [
      "Login / signup / logout / password reset endpoints",
      "Token vs HttpOnly cookie mechanism and CSRF strategy",
      "Session profile lookup and error codes",
    ],
  },
  dashboard: {
    feature: "dashboard",
    contractStatus: "PENDING_BACKEND_CONTRACT",
    runtimeMode: "local-demo",
    requiresAuth: true,
    allowSilentDemoFallbackOnApiFailure: false,
    pendingItems: [
      "Summary metrics and severity counts contract",
      "Activity time-series range parameters",
      "Recent scans and recent findings pagination/response shape",
    ],
  },
  notifications: {
    feature: "notifications",
    contractStatus: "PENDING_BACKEND_CONTRACT",
    runtimeMode: "local-demo",
    requiresAuth: true,
    allowSilentDemoFallbackOnApiFailure: false,
    pendingItems: [
      "Paginated notifications list & filter query parameters",
      "Unread counter source",
      "Mark single read/unread and mark-all-read mutation contracts",
    ],
  },
  reports: {
    feature: "reports",
    contractStatus: "PENDING_BACKEND_CONTRACT",
    runtimeMode: "local-demo",
    requiresAuth: true,
    allowSilentDemoFallbackOnApiFailure: false,
    pendingItems: [
      "Report summary and findings list endpoints",
      "Vulnerability remediation detail schema",
      "Optional backend PDF/report file download endpoint",
    ],
  },
  assistant: {
    feature: "assistant",
    contractStatus: "PENDING_BACKEND_CONTRACT",
    runtimeMode: "local-demo",
    requiresAuth: true,
    allowSilentDemoFallbackOnApiFailure: false,
    pendingItems: [
      "Conversation threads list and message history contracts",
      "Prompt submission with report/finding context",
      "Backend Qwen timeout, cancellation, and error behavior",
    ],
  },
  uploads: {
    feature: "uploads",
    contractStatus: "PENDING_BACKEND_CONTRACT",
    runtimeMode: "local-demo",
    requiresAuth: true,
    allowSilentDemoFallbackOnApiFailure: false,
    pendingItems: [
      "Scan creation & multipart file upload contract",
      "Confirmed server file limits and MIME types",
      "Scan job progress polling or status contract",
    ],
  },
  history: {
    feature: "history",
    contractStatus: "PENDING_BACKEND_CONTRACT",
    runtimeMode: "local-demo",
    requiresAuth: true,
    allowSilentDemoFallbackOnApiFailure: false,
    pendingItems: [
      "Paginated audit history list and search/status filters",
    ],
  },
  settings: {
    feature: "settings",
    contractStatus: "PENDING_BACKEND_CONTRACT",
    runtimeMode: "local-demo",
    requiresAuth: true,
    allowSilentDemoFallbackOnApiFailure: false,
    pendingItems: [
      "Profile fetch/update endpoint",
      "Notification and locale preference persistence contract",
    ],
  },
};

export class IntegrationService {
  getFeatureStatus(feature: FeatureIntegrationKey): FeatureIntegrationRecord {
    return FEATURE_INTEGRATION_REGISTRY[feature];
  }

  getAllStatuses(): FeatureIntegrationRecord[] {
    return Object.values(FEATURE_INTEGRATION_REGISTRY);
  }

  isFeatureApiReady(feature: FeatureIntegrationKey): boolean {
    const record = FEATURE_INTEGRATION_REGISTRY[feature];
    return (
      API_INTEGRATION_CONFIG.isBaseUrlConfigured &&
      record.contractStatus === "CONFIRMED" &&
      record.runtimeMode === "api-connected"
    );
  }

  /**
   * Prevents accidental API calls before backend contracts are confirmed
   * and enforces explicit error states instead of silent fallback to demo data.
   */
  assertFeatureApiReady(feature: FeatureIntegrationKey): void {
    if (this.isFeatureApiReady(feature)) return;
    throw new ApiClientError(
      `Backend contract for "${feature}" is still PENDING confirmation.`,
      0,
      { feature, status: FEATURE_INTEGRATION_REGISTRY[feature].contractStatus },
      "UNCONFIGURED"
    );
  }
}

export const integrationService = new IntegrationService();
