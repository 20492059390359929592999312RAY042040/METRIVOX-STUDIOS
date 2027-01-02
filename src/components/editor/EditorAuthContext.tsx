import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

interface EditorAuthContextValue {
  token: string | null;
  username: string | null;
  configured: boolean;
  statusLoaded: boolean;
  login: (username: string, password: string) => Promise<{
    ok: boolean;
    lockedOut: boolean;
    attemptsLeft: number;
    message?: string;
  }>;
  claim: (username: string, password: string) => Promise<{ ok: boolean; message?: string }>;
  logout: () => void;
  refreshStatus: () => Promise<void>;
}

const EditorAuthContext = createContext<EditorAuthContextValue | null>(null);

export function EditorAuthProvider({ children }: { children: ReactNode }) {
  // Strictly held in React memory (never localStorage or sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [configured, setConfigured] = useState(true);
  const [statusLoaded, setStatusLoaded] = useState(false);

  const refreshStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/editor/status', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        configured: boolean;
        authenticated: boolean;
        user: string | null;
      };
      setConfigured(Boolean(data.configured));
      if (!data.authenticated && token) {
        setToken(null);
        setUsername(null);
      } else if (data.user) {
        setUsername(data.user);
      }
    } catch {
      // Server offline fallback
    } finally {
      setStatusLoaded(true);
    }
  }, [token]);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  const login = useCallback(async (u: string, p: string) => {
    const res = await fetch('/api/editor/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: u, password: p }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      token?: string;
      user?: string;
      lockedOut?: boolean;
      attemptsLeft?: number;
      message?: string;
      error?: string;
    };
    if (res.ok && data.ok && data.token) {
      setToken(data.token);
      setUsername(data.user ?? u);
      setConfigured(true);
      return { ok: true, lockedOut: false, attemptsLeft: 3 };
    }
    return {
      ok: false,
      lockedOut: Boolean(data.lockedOut),
      attemptsLeft: typeof data.attemptsLeft === 'number' ? data.attemptsLeft : 0,
      message: data.message ?? data.error ?? 'Wrong name or password.',
    };
  }, []);

  const claim = useCallback(async (u: string, p: string) => {
    const res = await fetch('/api/editor/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: u, password: p }),
    });
    const data = (await res.json()) as { ok?: boolean; token?: string; user?: string; error?: string };
    if (res.ok && data.ok && data.token) {
      setToken(data.token);
      setUsername(data.user ?? u);
      setConfigured(true);
      return { ok: true };
    }
    return { ok: false, message: data.error ?? 'Could not initialize editor login.' };
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUsername(null);
  }, []);

  return (
    <EditorAuthContext.Provider
      value={{ token, username, configured, statusLoaded, login, claim, logout, refreshStatus }}
    >
      {children}
    </EditorAuthContext.Provider>
  );
}

export function useEditorAuth() {
  const ctx = useContext(EditorAuthContext);
  if (!ctx) throw new Error('useEditorAuth must be used inside EditorAuthProvider');
  return ctx;
}
