import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Remove JWTs left by versions that used browser-readable storage.
    localStorage.removeItem('token');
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
    await api.post('/api/auth/logout', {}, { skipAuthRedirect: true });
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, refreshUser: fetchUser, loading, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
