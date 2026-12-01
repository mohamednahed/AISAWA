# AISAWA — Backend API Integration Requirements (Pending Confirmation)

**Document Status:** Phase 3 — Frontend Integration Readiness  
**Prepared By:** Frontend Architecture Team  
**Backend Owner:** Sanad  
**Important Notice:**  
All endpoints, HTTP methods, request payloads, authentication mechanisms, and response schemas in this document are **PENDING** confirmation from Sanad. Nothing below asserts or assumes an existing backend endpoint, and no backend contracts have been invented in the frontend code.

---

## Legend & Contract Boundaries

Every feature explicitly separates:
1. **Confirmed Backend Requirements:** Constraints and UX behaviors the frontend is already prepared to support.
2. **Pending Decisions from Sanad (`PENDING`):** Exact API specifications required before wiring real network calls.
3. **Frontend-Only Functionality:** Client-side state, rendering, pre-validation, and formatting handled strictly in the browser.

---

## 1. Cross-Cutting Architecture & Transport Requirements

### Confirmed Backend Requirements
- The frontend uses `ApiClient` (`src/services/api-client.ts`) configured via `VITE_API_BASE_URL` (empty during Local Demo Mode).
- `ApiClient` already supports:
  - `GET`, `POST`, `PUT`, `PATCH`, `DELETE`
  - `AbortSignal` request cancellation (and automatically cancels active requests on screen changes)
  - Configurable timeouts (`15000 ms` default, overrideable per request)
  - JSON (`application/json`) and `FormData` multipart payloads (automatically removing manual `Content-Type` headers for `FormData`)
  - `onUploadProgress` tracking via `XMLHttpRequest`
  - Binary `Blob` / `ArrayBuffer` file downloads with `Content-Disposition` filename parsing
  - Centralized `ApiClientError` normalization (`HTTP_ERROR`, `TIMEOUT`, `ABORTED`, `NETWORK_ERROR`, `PARSE_ERROR`, `UNCONFIGURED`)
- Local demonstration data is strictly isolated in `integrationService` (`src/services/integration.service.ts`) and will **never** be used as a silent fallback when a real API call fails.

### Pending Decisions from Sanad (`PENDING`)
| Item | Status | Information Required from Sanad |
| :--- | :--- | :--- |
| Base API URL & Versioning | `PENDING` | Development/staging/production base path (e.g., `/api/v1` vs root), CORS origins, and credentials policy. |
| Authentication Mechanism | `PENDING` | Bearer token (`Authorization` header) vs `HttpOnly` session cookies + CSRF header strategy. |
| Token Refresh / Expiry Handling | `PENDING` | `401` refresh flow, session expiry behavior, and logout invalidation rules. |
| Standard Error Envelope | `PENDING` | Canonical JSON error shape (e.g., error code, localized or raw message, field-level validation errors). |
| Pagination Envelope | `PENDING` | Page/limit vs cursor pagination query keys and total-count metadata structure. |
| Localization Header | `PENDING` | Whether backend expects `Accept-Language` (`en` / `ar`) for localized server responses/reports. |

### Frontend-Only Functionality
- Language preference (`en` / `ar`) and `RTL` / `LTR` direction switching (`src/core/i18n.ts`).
- Light / Dark theme preference (`src/features/theme.feature.ts`) persisted in browser `localStorage`.
- Client-side UI state transitions, router navigation across the 12 screens, and DOM sanitization via `createEl` / `textContent`.

---

## 2. Authentication & Session (`login`, `signup`, `forgot-password`)

### Confirmed Backend Requirements
- Frontend validates name length (`>= 2`), email syntax, password length (`>= 8`), password confirmation match, and Terms acceptance before submitting.
- Login/Signup/Reset forms disable submit buttons cleanly during pending operations and display field-level or toast errors without fake success messages.
- `SessionService` (`src/services/session.service.ts`) tracks `unauthenticated`, `local-demo`, and `api-authenticated` modes separately.

### Pending Decisions from Sanad (`PENDING`)
| Contract Aspect | Status | Required Details |
| :--- | :--- | :--- |
| Endpoint URLs | `PENDING` | Login, registration, logout, current-user session check, and password recovery endpoints. |
| HTTP Methods | `PENDING` | Confirm methods for login, signup, session introspection, logout, and reset request. |
| Request Parameters | `PENDING` | Any query/header parameters (e.g., locale or CSRF token). |
| Request Body | `PENDING` | Exact field names for credentials, full name, email, password confirmation, remember-me, and reset email. |
| Response Structure | `PENDING` | Returned user summary (`id`, `name`, `email`, role/permissions) and session/token fields if applicable. |
| Authentication Requirements | `PENDING` | Public routes vs authenticated session check requirements; cookie `SameSite`/`Secure` flags if cookie-based. |
| Permissions | `PENDING` | Account roles or verification gates (e.g., email verification required before scanning). |
| Error Responses | `PENDING` | Status codes (`400`, `401`, `403`, `409`, `422`, `429`) and field error mapping. |
| Pagination | N/A | Not applicable. |
| Loading & Completion Behavior | `PENDING` | Whether signup logs the user in immediately or requires email confirmation before dashboard access. |

### Frontend-Only Functionality
- Client-side password visibility toggle, password strength meter (`checkPasswordStrength`), and optional remembered email (`localStorage`) pre-fill.

---

## 3. Dashboard (`dashboard`)

### Frontend UI Elements Prepared for Backend Data
1. **Statistics Cards (`.statline`):**
   - Security scans total count (`[data-i18n="stat.scans"]`)
   - Completed scans count (`[data-i18n="stat.completed"]`)
   - Open findings count (`[data-i18n="stat.open"]`)
   - Critical findings count (`[data-i18n="stat.critical"]`)
2. **Activity Chart (`svg.chart`, `.chart-badge`, `.axis`):**
   - Time-series data points (`date`, scan count) and period-over-period badge.
3. **Severity Distribution (`.donut`, `.legend`):**
   - Counts and calculated conic-gradient/bar percentages (`calculateSeverityDistribution` in `src/core/transformers.ts`) for `critical`, `high`, `medium`, `low`, and `total`.
4. **Recent Scans Table (`#dash-activity-body`):**
   - Target name/URL, scan status (`running`, `completed`, `critical`, `failed`), date, and target action (`progress` or `report` ID).
5. **Recent Findings / Reports List (`#dash-reports-list`):**
   - Target/finding label, severity/count summary, timestamp, and navigation identifier (`reportId` or `findingId`).

### Pending Decisions from Sanad (`PENDING`)
| Contract Aspect | Status | Required Details |
| :--- | :--- | :--- |
| Endpoint URL(s) | `PENDING` | Single aggregated dashboard endpoint vs separate stats, chart, and recent lists endpoints. |
| HTTP Method | `PENDING` | Confirm `GET` route(s). |
| Request Parameters | `PENDING` | Date range / window filter for the activity chart; limit for recent scans/findings; optional search query. |
| Request Body | N/A | Typically none for `GET`. |
| Response Structure | `PENDING` | Exact field names for totals, chart buckets, severity counts, recent scans, and recent findings. |
| Authentication Requirements | `PENDING` | Authenticated user scope required (`401` handling). |
| Permissions | `PENDING` | Account-scoped data isolation rules (only owner's scans/findings). |
| Error Responses | `PENDING` | Status codes and error body shown in `#dash-state-box.is-error`. |
| Pagination | `PENDING` | Limit/page size for recent scans and recent findings widgets. |
| Loading & Completion Behavior | `PENDING` | Synchronous response expectations and whether running scans auto-refresh. |

### Frontend-Only Functionality
- Interactive hover/focus chart tooltips (`#dash-chart-tooltip`), UI preview state controls (`ready` / `loading` / `empty` / `error`), and client-side `#topbar-search` text filtering on loaded rows.

---

## 4. Notifications (`notifications` & Topbar Bell)

### Frontend UI Elements Prepared for Backend Data
- Topbar numeric unread badge (`#bell-count-badge`) and `.dot` indicator.
- Page unread counter pill (`#note-active-counter`).
- Notification cards (`.note-box`): kind (`critical`, `scan`, `resolved`, `system`), title, severity/status pill, timestamp, description, affected endpoint/target, CVE/classification tag, navigation link (`report` / `new-scan`), and `read` state.
- Toolbar controls: category filter (`[data-filter]`), unread-only toggle (`#note-unread-only`), search input (`#note-search`), Mark all as read (`#mark-read`), and single-card toggle (`.note-mark-single`).
- Dedicated state containers: `#note-loading-state`, `#note-error-state`, `#note-empty-state`.

### Pending Decisions from Sanad (`PENDING`)
| Contract Aspect | Status | Required Details |
| :--- | :--- | :--- |
| Endpoint URLs | `PENDING` | Fetch notifications list, unread count, mark single read/unread, and mark all as read. |
| HTTP Methods | `PENDING` | Confirm `GET` for list/count and `PATCH` / `POST` for read-state mutations. |
| Request Parameters | `PENDING` | Query params for category filter, `unreadOnly`, search keyword `q`, `page`, `limit`. |
| Request Body | `PENDING` | Payload for marking single notification read/unread or bulk mark-all-read. |
| Response Structure | `PENDING` | Notification item schema (ID, category, severity, message, target metadata, `isRead`, timestamp, deep-link target ID) + unread counter. |
| Authentication Requirements | `PENDING` | Authenticated user session required. |
| Permissions | `PENDING` | User can only view and modify their own notifications. |
| Error Responses | `PENDING` | Failure codes for list load and read-toggle rollback/error banner. |
| Pagination | `PENDING` | Page number/limit or cursor (`nextCursor`, `hasMore`, `total`) for scrolling/paging long feeds. |
| Loading & Completion Behavior | `PENDING` | Polling interval vs WebSocket/SSE vs fetch-on-navigation for unread counter updates. |

### Frontend-Only Functionality
- Local demonstration cards (`n1`–`n5`), instant client-side text filtering, badge formatting (`99+`), and localized labels.

---

## 5. Reports and Findings (`report` & `vulnerability`)

### Frontend UI Elements Prepared for Backend Data
- Report header: target name, scan completion date, score, categories count, findings count.
- Severity breakdown (`.donut`, `.legend`) and category mini-bars (`.mini-bars`).
- Prioritized findings table (`#report-findings-body`) with category, severity (`critical`, `high`, `medium`, `low`), and finding ID.
- Vulnerability detail view (`vulnerability` screen): title, subtitle/file/line, severity badge, vulnerable code snippet (`#vuln-wrong-code`), impact explanation (`#vuln-stay-body`), language reference guidance (`#vuln-guide-body`), remediated snippet (`#vuln-fixed-code`), and source citation (`#vuln-source-cite`).

### Pending Decisions from Sanad (`PENDING`)
| Contract Aspect | Status | Required Details |
| :--- | :--- | :--- |
| Endpoint URLs | `PENDING` | Get report summary/details by `reportId`, list/filter report findings, get single finding detail by `findingId`, and optional backend PDF export download URL. |
| HTTP Methods | `PENDING` | Confirm `GET` endpoints (and whether PDF export is `GET` or `POST`). |
| Request Parameters | `PENDING` | `reportId`, `findingId`, `severity` filter, category filter, pagination params. |
| Request Body | `PENDING` | None for `GET`; confirm if PDF export takes options (language/sections). |
| Response Structure | `PENDING` | Complete report summary, category counts, findings array, and finding remediation object (with optional EN/AR fields or `Accept-Language` handling). |
| Authentication Requirements | `PENDING` | Authenticated access required. |
| Permissions | `PENDING` | Ownership verification so users cannot access another account's `reportId` or `findingId`. |
| Error Responses | `PENDING` | `404` when report/finding does not exist, `403` when unauthorized, `500` handling. |
| Pagination | `PENDING` | Pagination on `#report-findings-body` when reports contain dozens or hundreds of findings. |
| Loading & Completion Behavior | `PENDING` | Loading skeleton/state before report data arrives; async export status if backend PDF generation takes >1 request. |

### Frontend-Only Functionality
- Client-side severity chip filtering over loaded findings, clipboard copy for `#vuln-fixed-code`, and browser print preview (`window.print()` with `#report-print-header` and Arabic RTL / English LTR `@media print` styles). The frontend explicitly labels browser print as local print preview until a backend PDF download endpoint is connected.

---

## 6. AI Assistant (`chat`)

### Frontend UI Elements Prepared for Backend Data
- Thread sidebar (`.threads`): conversation thread buttons linked to finding/audit context.
- Message feed (`#thread`): sender label, timestamp, message body, typing/loading bubble, `#chat-empty-state`, `#chat-error-box`.
- Right-hand context sidebar (`.findings`): linked open findings and full report shortcut.
- Prompt composer (`#chat-form`, `#chat-input`, `#chat-send-btn`) and suggested prompt chips.

### Pending Decisions from Sanad (`PENDING`)
| Contract Aspect | Status | Required Details |
| :--- | :--- | :--- |
| Endpoint URLs | `PENDING` | List threads/conversations, fetch messages for a thread, create/clear thread, and send a user prompt (backed by Qwen on the server). |
| HTTP Methods | `PENDING` | Confirm `GET` for threads/messages, `POST` for sending prompts, `DELETE` (or `POST`) for clearing/archiving. |
| Request Parameters | `PENDING` | `reportId`, `findingId`, `threadId`, message pagination params. |
| Request Body | `PENDING` | Prompt text, `threadId` / `reportId` / `findingId` context identifiers, and language preference. |
| Response Structure | `PENDING` | Thread metadata, message items (`id`, `role`, `content`, `createdAt`), and assistant reply object. |
| Authentication Requirements | `PENDING` | Authenticated session required; **Qwen credentials must remain strictly server-side**. |
| Permissions | `PENDING` | User may only query reports/findings owned by their account. |
| Error Responses | `PENDING` | Model timeout (`504`), rate limit (`429`), validation (`400`/`422`), unavailable AI backend (`503`). |
| Pagination | `PENDING` | Message history pagination (`before` / `limit` / `page`) for long threads. |
| Loading & Completion Behavior | `PENDING` | Standard JSON response vs streaming (SSE), expected Qwen timeout budget (`>15s` may require overriding `timeoutMs` on `ApiClient`). |

### Frontend-Only Functionality
- Local input validation (`non-empty`, `<= 1000` characters), suggested prompt chip auto-fill, message timestamp formatting, and fixed local demonstration replies (no Qwen connection).

---

## 7. Uploads and Scans (`new-scan` & `progress`)

### Frontend UI Elements Prepared for Backend Data
- Target URL input (`#target-url`), ownership consent checkbox (`#own`), code snippet textarea (`#snippet`).
- Drag-and-drop & picker (`#drop`, `#file`) + `#scan-file-list` displaying file name, formatted size, and file type badge.
- Inline error & status banners (`#scan-error-box`, `#scan-status-box`) + Submit button (`#scan-start-btn`).
- Progress screen (`progress`): 7 pipeline stages (`.pipe`), overall percentage bar, elapsed timer, marked snippets counter, and live event log (`.log`).

### Pending Decisions from Sanad (`PENDING`)
| Contract Aspect | Status | Required Details |
| :--- | :--- | :--- |
| Endpoint URLs | `PENDING` | Submit/create scan (URL, files, and/or snippet), check scan status/progress, and optionally cancel a running scan. |
| HTTP Methods | `PENDING` | Confirm `POST` for scan creation/upload and `GET` for progress polling (or WebSocket/SSE URL if streaming). |
| Request Parameters | `PENDING` | `scanId` for status polling/cancellation. |
| Request Body | `PENDING` | Confirm `multipart/form-data` field names (e.g., files array key, `targetUrl`, `snippet`, `ownershipConfirmed`) vs separate presigned upload flow. |
| Response Structure | `PENDING` | Created `scanId`, initial status, and progress schema (current stage, percentage, elapsed time, event log items, and resulting `reportId` upon completion). |
| Authentication Requirements | `PENDING` | Authenticated session + ownership verification rules. |
| Permissions | `PENDING` | Account quotas, allowed scan targets, and ownership confirmation audit rules. |
| Error Responses | `PENDING` | Unsupported file type (`415`), payload too large (`413`), invalid URL (`422`), quota exceeded (`429`), and scan failure reasons. |
| Pagination | N/A | Not applicable for single scan status (confirm if event log is capped or paged). |
| Loading & Completion Behavior | `PENDING` | Upload progress tracking via `ApiClient.onUploadProgress`, polling interval, terminal states (`completed`, `failed`), and redirect trigger to `report`. |

### Frontend-Only Functionality
- Client-side pre-validation using `APP_CONFIG.uploadLimits` (`.py`, `.js`, `.jsx`, `.ts`, non-empty, `<= 2 MB`, max `10` files), `http://` / `https://` URL syntax validation, and ownership checkbox check. No files are uploaded and no network scanning is performed.

---

## 8. Audit History (`history`)

### Frontend UI Elements Prepared for Backend Data
- Summary counters: Total scans, This month, Completed, Failed.
- History table (`#history-table-body`): target, date, type (`Address` / `File`), status badge, findings count, critical count, and action (`Progress` or `Report`).

### Pending Decisions from Sanad (`PENDING`)
| Contract Aspect | Status | Required Details |
| :--- | :--- | :--- |
| Endpoint URL | `PENDING` | History list endpoint and summary counters source. |
| HTTP Method | `PENDING` | Confirm `GET`. |
| Request Parameters | `PENDING` | Search query, status filter, date range, sort order, `page`, `limit`. |
| Request Body | N/A | None for `GET`. |
| Response Structure | `PENDING` | Summary totals + history items (`scanId`, `reportId`, target, type, status, counts, timestamp). |
| Authentication Requirements | `PENDING` | Authenticated session required. |
| Permissions | `PENDING` | Account-scoped audit history only. |
| Error Responses | `PENDING` | Standard error structure for failed table fetch. |
| Pagination | `PENDING` | Page/limit or cursor pagination controls. |
| Loading & Completion Behavior | `PENDING` | Loading indicator and empty state when account has zero scans. |

### Frontend-Only Functionality
- Client-side row filtering via `#topbar-search` and `#history-empty` empty state display.

---

## 9. User Settings & Preferences (`settings`)

### Frontend UI Elements Prepared for Backend Data
- Profile summary card (`.profile-row`), Name input (`#set-name`), Email input (`#set-email`), read-only password display (`#set-pass`).
- Preference controls: Theme (`#theme`), Language (`#lang`), Email when a scan finishes (`#set-mail-scan`), Email for critical findings (`#set-mail-crit`).

### Pending Decisions from Sanad (`PENDING`)
| Contract Aspect | Status | Required Details |
| :--- | :--- | :--- |
| Endpoint URLs | `PENDING` | Fetch profile/preferences and update profile/notification settings. |
| HTTP Methods | `PENDING` | Confirm `GET` and `PATCH` / `PUT`. |
| Request Parameters | `PENDING` | None beyond session/user context unless specified. |
| Request Body | `PENDING` | Updatable profile fields and notification toggle keys. |
| Response Structure | `PENDING` | Canonical user profile and saved preferences object. |
| Authentication Requirements | `PENDING` | Authenticated session required (plus email re-verification rules if email changes). |
| Permissions | `PENDING` | User can only read/update their own settings. |
| Error Responses | `PENDING` | Validation errors (`400`/`422`) and duplicate email conflict (`409`). |
| Pagination | N/A | Not applicable. |
| Loading & Completion Behavior | `PENDING` | Explicit server confirmation before showing saved state; revert toggle if request fails. |

### Frontend-Only Functionality
- Language (`en` / `ar`) and Light/Dark theme persistence in browser `localStorage`.

---

## 10. Integration Sign-Off Checklist (Before Phase 4)

Before replacing any Local Demo Mode behavior with live API calls:
1. Sanad confirms all `PENDING` entries above and provides example JSON error and success payloads.
2. Authentication mechanism (Bearer token vs `HttpOnly` cookie + CSRF) is finalized and tested across CORS.
3. Environment variable `VITE_API_BASE_URL` is configured per environment (never committing secrets to `.env*`).
4. `FEATURE_INTEGRATION_REGISTRY` in `src/services/integration.service.ts` is updated feature-by-feature from `"PENDING_BACKEND_CONTRACT"` to `"CONFIRMED"` only after contract verification.
