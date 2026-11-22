import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Security standard: purge any sensitive tokens from browser-accessible storage
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('jwt');
      localStorage.removeItem('user');
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
    } catch {}
    fetchUser();
  }, []);

  const fetchUser = async () => {
    try {
      const res = await api.get('/api/auth/me', {
        showGlobalLoader: false,
        suppressGlobalErrorToast: true,
        skipAuthRedirect: true
      });
      setUser(res.data);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = (userData) => {
    setUser(userData);
  };

  const logout = async () => {
    try {
      await api.post('/api/auth/logout', {}, { skipAuthRedirect: true });
    } finally {
      setUser(null);
      try {
        localStorage.removeItem('token');
        localStorage.removeItem('jwt');
        localStorage.removeItem('user');
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
      } catch {}
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, refreshUser: fetchUser, loading, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
