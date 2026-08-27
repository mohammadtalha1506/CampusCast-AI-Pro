import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../api/endpoints';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('campuscast_token');
    const savedUser = localStorage.getItem('campuscast_user');

    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
      } catch {
        logout();
      }
    }
    setLoading(false);
  }, []);

  const login = useCallback(async (username, password) => {
    const { data } = await authAPI.login({ username, password });
    if (data.success) {
      const { token: newToken, refreshToken, user: userData } = data.data;
      setToken(newToken);
      setUser(userData);
      localStorage.setItem('campuscast_token', newToken);
      localStorage.setItem('campuscast_refresh_token', refreshToken);
      localStorage.setItem('campuscast_user', JSON.stringify(userData));
      return userData;
    }
    throw new Error(data.message || 'Login failed');
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('campuscast_token');
    localStorage.removeItem('campuscast_refresh_token');
    localStorage.removeItem('campuscast_user');
  }, []);

  const isAdmin = user?.role === 'super_admin' || user?.role === 'admin';
  const isSuperAdmin = user?.role === 'super_admin';
  const isClassroom = user?.role === 'classroom';

  return (
    <AuthContext.Provider value={{
      user, token, loading, login, logout,
      isAuthenticated: !!token,
      isAdmin,
      isSuperAdmin,
      isClassroom,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
