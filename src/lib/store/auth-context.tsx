'use client';

// Customer auth (STORE_CONTRACT §8). Token (typ:"customer", aud:"store") + customer
// snapshot live in localStorage so the guest→customer transition survives reloads.
// The cart merge-on-login (§5.3.2) is driven by CartProvider watching the token.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { storeApi, TOKEN_KEY, CUSTOMER_KEY, SESSION_EXPIRED_EVENT } from './client';
import { termsFields } from './terms';
import type { Customer } from './types';

type AuthContextValue = {
  customer: Customer | null;
  token: string | null;
  isAuthed: boolean;
  ready: boolean;
  /** True after the server refused our token (as opposed to the shopper signing out). */
  sessionExpired: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  signup: (input: SignupInput) => Promise<{ loggedIn: boolean; detail: string }>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  setCustomer: (c: Customer) => void;
  /** Keeps the shopper signed in on this device with a token the server just issued (after a password change). */
  replaceToken: (token: string) => void;
  /** Drops the session on this device without calling the server (it already ended it). */
  endSessionLocally: () => void;
};

export type SignupInput = {
  name: string;
  email: string;
  password: string;
  phone?: string;
  /** "Email me offers and news". Sent only when ticked. */
  marketing_opt_in?: boolean;
  /** The consent tick. */
  terms_accepted: boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomerState] = useState<Customer | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);

  // The server refused our token on some call: the session is over. Screens that need
  // a customer then send the visitor to sign in and back (see RequireCustomer).
  useEffect(() => {
    const onExpired = () => {
      setToken(null);
      setCustomerState(null);
      setSessionExpired(true);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  // Hydrate from localStorage once on mount.
  useEffect(() => {
    try {
      const t = window.localStorage.getItem(TOKEN_KEY);
      const c = window.localStorage.getItem(CUSTOMER_KEY);
      if (t) setToken(t);
      if (c) setCustomerState(JSON.parse(c) as Customer);
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);

  // Signing in or out in another tab counts here too: the two tabs share one cart, and signing
  // in moves it from the browser to the account.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== null && e.key !== TOKEN_KEY && e.key !== CUSTOMER_KEY) return;
      try {
        const t = window.localStorage.getItem(TOKEN_KEY);
        const c = window.localStorage.getItem(CUSTOMER_KEY);
        setCustomerState(t && c ? (JSON.parse(c) as Customer) : null);
        setToken(t);
        if (t) setSessionExpired(false);
      } catch {
        /* ignore */
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const persist = useCallback((t: string | null, c: Customer | null) => {
    try {
      if (t) window.localStorage.setItem(TOKEN_KEY, t);
      else window.localStorage.removeItem(TOKEN_KEY);
      if (c) window.localStorage.setItem(CUSTOMER_KEY, JSON.stringify(c));
      else window.localStorage.removeItem(CUSTOMER_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const setCustomer = useCallback(
    (c: Customer) => {
      setCustomerState(c);
      persist(token, c);
    },
    [persist, token],
  );

  const login = useCallback(
    async (identifier: string, password: string) => {
      const res = await storeApi.login({ identifier, password });
      setToken(res.access_token);
      setCustomerState(res.customer);
      setSessionExpired(false);
      persist(res.access_token, res.customer);
    },
    [persist],
  );

  const signup = useCallback(
    async (input: SignupInput) => {
      const terms = await termsFields(input.terms_accepted);
      const reg = await storeApi.register({ ...input, ...terms });
      // The server signs the new shopper in (201 with a session) and email verification
      // stays optional, so the shopper carries straight on to where they were going.
      if (reg.access_token && reg.customer) {
        setToken(reg.access_token);
        setCustomerState(reg.customer);
        setSessionExpired(false);
        persist(reg.access_token, reg.customer);
        return { loggedIn: true, detail: reg.detail ?? '' };
      }
      // The older server answered 202 with no session. Try to sign in with what was just
      // typed; if that is not allowed, show its "check your email" message.
      try {
        await login(input.email, input.password);
        return { loggedIn: true, detail: reg.detail ?? '' };
      } catch {
        return { loggedIn: false, detail: reg.detail ?? 'Please check your email to continue.' };
      }
    },
    [login, persist],
  );

  const replaceToken = useCallback(
    (t: string) => {
      setToken(t);
      persist(t, customer);
    },
    [persist, customer],
  );

  const endSessionLocally = useCallback(() => {
    setToken(null);
    setCustomerState(null);
    persist(null, null);
  }, [persist]);

  const logout = useCallback(async () => {
    try {
      await storeApi.logout();
    } catch {
      /* stateless logout — best effort */
    }
    setToken(null);
    setCustomerState(null);
    persist(null, null);
  }, [persist]);

  const refresh = useCallback(async () => {
    if (!token) return;
    try {
      const c = await storeApi.me();
      setCustomerState(c);
      persist(token, c);
    } catch {
      // Token invalid/expired/blocked — drop the session.
      setToken(null);
      setCustomerState(null);
      persist(null, null);
    }
  }, [persist, token]);

  const value = useMemo<AuthContextValue>(
    () => ({
      customer,
      token,
      isAuthed: !!token,
      ready,
      sessionExpired,
      login,
      signup,
      logout,
      refresh,
      setCustomer,
      replaceToken,
      endSessionLocally,
    }),
    [customer, token, ready, sessionExpired, login, signup, logout, refresh, setCustomer, replaceToken, endSessionLocally],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
