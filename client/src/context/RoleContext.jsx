import React, { createContext, useContext, useState } from 'react';

const RoleContext = createContext();

export function RoleProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('aerocampus_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem('aerocampus_token') || null;
  });

  const login = (userData, userToken) => {
    setUser(userData);
    setToken(userToken);
    localStorage.setItem('aerocampus_user', JSON.stringify(userData));
    localStorage.setItem('aerocampus_token', userToken);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('aerocampus_user');
    localStorage.removeItem('aerocampus_token');
  };

  const currentRole = user?.role || 'Guest';

  return (
    <RoleContext.Provider
      value={{
        user,
        token,
        currentRole,
        isAuthenticated: !!token,
        login,
        logout
      }}
    >
      {children}
    </RoleContext.Provider>
  );
}

export const useRole = () => useContext(RoleContext);