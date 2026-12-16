import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setOnAuthFailure,
  setTokens,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getAccessToken() || getRefreshToken()));

  const logout = useCallback((redirect = false) => {
    clearTokens();
    setUser(null);
    if (redirect) {
      navigate('/login', { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    setOnAuthFailure(() => {
      clearTokens();
      setUser(null);
      navigate('/login', {
        replace: true,
        state: { error: 'Sua sessão expirou. Faça login novamente.' },
      });
    });

    return () => setOnAuthFailure(null);
  }, [navigate]);

  const refreshUser = useCallback(async () => {
    const me = await api.get('/auth/eu/');
    setUser(me);
    return me;
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrapAuth() {
      const hasToken = Boolean(getAccessToken() || getRefreshToken());
      if (!hasToken) {
        if (active) setLoading(false);
        return;
      }

      try {
        const me = await api.get('/auth/eu/');
        if (active) {
          setUser(me);
        }
      } catch {
        clearTokens();
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    bootstrapAuth();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const tokens = await api.post(
      '/auth/login/',
      { username: email.trim().toLowerCase(), password },
      { auth: false, skipAuthRefresh: true }
    );
    setTokens(tokens);
    const me = await api.get('/auth/eu/');
    setUser(me);
    return me;
  }, []);

  const register = useCallback(
    async ({ nome, email, senha }) => {
      const cleanEmail = email.trim().toLowerCase();
      await api.post(
        '/auth/cadastro/',
        { nome: nome.trim(), email: cleanEmail, senha },
        { auth: false, skipAuthRefresh: true }
      );
      return login(cleanEmail, senha);
    },
    [login]
  );

  const updateProfile = useCallback(async ({ nome }) => {
    const updated = await api.patch('/auth/eu/', { nome: nome.trim() });
    setUser(updated);
    return updated;
  }, []);

  const isAuthenticated = Boolean(user);
  const isStaff = Boolean(user?.is_staff);

  const value = {
    user,
    loading,
    isAuthenticated,
    isAdmin: isStaff,
    is_staff: isStaff,
    login,
    register,
    logout,
    refreshUser,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider.');
  }
  return context;
}
