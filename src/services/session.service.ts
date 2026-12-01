import { apiClient, type ApiClient } from "./api-client.ts";
import { integrationService } from "./integration.service.ts";

export interface FrontendUserSummary {
  id: string;
  name: string;
  email: string;
}

export type SessionMode = "unauthenticated" | "local-demo" | "api-authenticated";

export interface FrontendSessionState {
  mode: SessionMode;
  isAuthenticated: boolean;
  isDemoPreview: boolean;
  user: FrontendUserSummary | null;
}

/**
 * Frontend-only session state manager.
 * Real authentication, tokens, cookies, and authorization contracts are PENDING Sanad's API confirmation.
 */
export class SessionService {
  private state: FrontendSessionState = {
    mode: "unauthenticated",
    isAuthenticated: false,
    isDemoPreview: false,
    user: null,
  };

  private readonly listeners = new Set<(state: Readonly<FrontendSessionState>) => void>();
  private readonly expiredListeners = new Set<() => void>();
  private unauthorizedUnsubscribe: (() => void) | null = null;

  getState(): Readonly<FrontendSessionState> {
    return {
      ...this.state,
      user: this.state.user ? { ...this.state.user } : null,
    };
  }

  isBackendAuthConfigured(): boolean {
    return integrationService.isFeatureApiReady("auth");
  }

  onSessionChange(listener: (state: Readonly<FrontendSessionState>) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  onSessionExpired(listener: () => void): () => void {
    this.expiredListeners.add(listener);
    return () => {
      this.expiredListeners.delete(listener);
    };
  }

  bindApiUnauthorizedHandler(client: ApiClient = apiClient): () => void {
    if (this.unauthorizedUnsubscribe) {
      this.unauthorizedUnsubscribe();
    }
    this.unauthorizedUnsubscribe = client.onError((error) => {
      if (error.status === 401 && this.state.mode === "api-authenticated") {
        this.handleSessionExpired(client);
      }
    });
    return () => {
      this.unauthorizedUnsubscribe?.();
      this.unauthorizedUnsubscribe = null;
    };
  }

  setAuthenticatedSession(user: FrontendUserSummary): void {
    this.state = {
      mode: "api-authenticated",
      isAuthenticated: true,
      isDemoPreview: false,
      user: { ...user },
    };
    this.notify();
  }

  enterLocalDemoPreview(displayName?: string, email?: string): void {
    this.state = {
      mode: "local-demo",
      isAuthenticated: false,
      isDemoPreview: true,
      user:
        displayName || email
          ? {
              id: "local-demo-user",
              name: displayName || "Local Demo User",
              email: email || "",
            }
          : null,
    };
    this.notify();
  }

  handleSessionExpired(client: ApiClient = apiClient): void {
    client.cancelAll();
    this.clearSession();
    this.expiredListeners.forEach((listener) => listener());
  }

  clearSession(): void {
    this.state = {
      mode: "unauthenticated",
      isAuthenticated: false,
      isDemoPreview: false,
      user: null,
    };
    this.notify();
  }

  private notify(): void {
    const snapshot = this.getState();
    this.listeners.forEach((listener) => listener(snapshot));
  }
}

export const sessionService = new SessionService();
