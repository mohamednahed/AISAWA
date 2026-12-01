export interface FrontendUserSummary {
  id: string;
  name: string;
  email: string;
}

export interface FrontendSessionState {
  isAuthenticated: boolean;
  user: FrontendUserSummary | null;
}

/**
 * Frontend-only session placeholder.
 * Real authentication, tokens, and authorization contracts are deferred until backend API alignment.
 */
export class SessionService {
  private state: FrontendSessionState = {
    isAuthenticated: false,
    user: null,
  };

  getState(): Readonly<FrontendSessionState> {
    return { ...this.state };
  }

  isBackendAuthConfigured(): boolean {
    return false;
  }

  clearPlaceholderSession(): void {
    this.state = {
      isAuthenticated: false,
      user: null,
    };
  }
}

export const sessionService = new SessionService();
