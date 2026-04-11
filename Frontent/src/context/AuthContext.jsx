import { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../api/authApi';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  // Track token in state so React "sees" the change
  const [token, setToken] = useState(localStorage.getItem('fitos_token'));

  useEffect(() => {
    const initAuth = async () => {
      if (token) {
        try {
          const userData = await authApi.getMe();
          setUser(userData);
        } catch (err) {
          // If token is invalid/expired, clean up
          handleLogout();
        }
      }
      setLoading(false);
    };
    initAuth();
  }, [token]); // Re-run whenever token state changes

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    localStorage.setItem('fitos_token', data.token);
    setToken(data.token); // Trigger state update
    setUser(data.user);
  };

  const register = async (userData) => {
    const data = await authApi.register(userData);
    localStorage.setItem('fitos_token', data.token);
    setToken(data.token); // Trigger state update
    setUser(data.user);
    // Backend returns token on register, so auto-login works here
  };

  const handleLogout = () => {
    localStorage.removeItem('fitos_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, login, register, logout: handleLogout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);