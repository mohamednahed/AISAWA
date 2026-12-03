import { ApiClientError } from "../services/api-client.ts";
import type { SupportedLang } from "./config.ts";

export type NormalizedSeverity = "critical" | "high" | "medium" | "low";

export interface SeverityCounts {
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface SeverityDistributionResult {
  total: number;
  percentages: SeverityCounts;
  conicStops: {
    a: string;
    b: string;
    c: string;
  };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function createInvalidResponseError(reason: string): ApiClientError {
  return new ApiClientError(reason, 0, null, "INVALID_RESPONSE");
}

export function assertRecord(value: unknown, context: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw createInvalidResponseError(`Unexpected response structure for ${context}`);
  }
  return value;
}

export function assertArray(value: unknown, context: string): unknown[] {
  if (!Array.isArray(value)) {
    throw createInvalidResponseError(`Expected array response for ${context}`);
  }
  return value;
}

export function toSafeString(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return fallback;
}

export function toFiniteNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function toNonNegativeInt(value: unknown, fallback = 0): number {
  const num = Math.floor(toFiniteNumber(value, fallback));
  return num >= 0 ? num : fallback;
}

export function toBooleanFlag(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") return value;
  if (value === "true" || value === 1 || value === "1") return true;
  if (value === "false" || value === 0 || value === "0") return false;
  return fallback;
}

export function normalizeSeverity(value: unknown): NormalizedSeverity {
  const raw = toSafeString(value).trim().toLowerCase();
  if (raw === "critical" || raw === "high" || raw === "medium" || raw === "low") {
    return raw;
  }
  return "low";
}

export function calculateSeverityDistribution(counts: SeverityCounts): SeverityDistributionResult {
  const critical = toNonNegativeInt(counts.critical);
  const high = toNonNegativeInt(counts.high);
  const medium = toNonNegativeInt(counts.medium);
  const low = toNonNegativeInt(counts.low);
  const total = critical + high + medium + low;

  if (total === 0) {
    return {
      total: 0,
      percentages: { critical: 0, high: 0, medium: 0, low: 0 },
      conicStops: { a: "0%", b: "0%", c: "0%" },
    };
  }

  const pctCrit = (critical / total) * 100;
  const pctHigh = (high / total) * 100;
  const pctMed = (medium / total) * 100;

  return {
    total,
    percentages: {
      critical: Math.round(pctCrit),
      high: Math.round(pctHigh),
      medium: Math.round(pctMed),
      low: Math.round((low / total) * 100),
    },
    conicStops: {
      a: `${pctCrit.toFixed(1)}%`,
      b: `${(pctCrit + pctHigh).toFixed(1)}%`,
      c: `${(pctCrit + pctHigh + pctMed).toFixed(1)}%`,
    },
  };
}

export function formatIsoDate(value: unknown, lang: SupportedLang): string {
  const raw = toSafeString(value).trim();
  if (!raw) return "—";
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;

  try {
    return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-GB", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(parsed);
  } catch {
    return raw;
  }
}

export function buildQueryParams(
  params: Record<string, string | number | boolean | null | undefined>
): Record<string, string | number | boolean> {
  const cleaned: Record<string, string | number | boolean> = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (typeof value === "string" && value.trim() === "") return;
    cleaned[key] = value;
  });
  return cleaned;
}
