import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api, getToken, setToken } from "../lib/api";

export interface User {
  id: string;
  name: string;
  email: string;
  isAdmin?: boolean;
  /** Admin panel "Kirish" tugmasi bilan shu foydalanuvchi hisobiga kirgan */
  impersonated?: boolean;
}

interface AuthContextValue {
  user: User | null;
  /** Token tekshirilayotganda true — himoyalangan sahifalar shu vaqt kutadi. */
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  /** Google bergan ID token bilan kirish (hisob bo'lmasa ochiladi) */
  loginWithGoogle: (credential: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/*
 * Oxirgi tekshirilgan foydalanuvchi tokeni bilan birga saqlanadi: kabinet
 * /auth/me javobini (server uzoqda, ~0.3–1 s) kutmasdan darhol chiziladi.
 * Token boshqa bo'lsa (admin boshqa hisobga kirgan va h.k.) ishlatilmaydi.
 */
const USER_KEY = "fz-user";

function readCachedUser(): User | null {
  const token = getToken();
  if (!token) return null;
  try {
    const cached = JSON.parse(window.localStorage.getItem(USER_KEY) ?? "null") as { token?: string; user?: User } | null;
    return cached?.token === token && cached.user ? cached.user : null;
  } catch {
    return null;
  }
}

function cacheUser(user: User | null): void {
  try {
    const token = getToken();
    if (user && token) window.localStorage.setItem(USER_KEY, JSON.stringify({ token, user }));
    else window.localStorage.removeItem(USER_KEY);
  } catch {
    /* localStorage yo'q — har safar /auth/me kutiladi */
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(readCachedUser);
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    api<{ user: User }>("/auth/me")
      .then(({ user }) => setUser(user))
      .catch(() => {
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!loading) cacheUser(user);
  }, [user, loading]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api<{ token: string; user: User }>("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    setToken(res.token);
    setUser(res.user);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const res = await api<{ token: string; user: User }>("/auth/register", {
      method: "POST",
      body: { name, email, password },
    });
    setToken(res.token);
    setUser(res.user);
  }, []);

  const loginWithGoogle = useCallback(async (credential: string) => {
    const res = await api<{ token: string; user: User }>("/auth/google", {
      method: "POST",
      body: { credential },
    });
    setToken(res.token);
    setUser(res.user);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, loginWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
