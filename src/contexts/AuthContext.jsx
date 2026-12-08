import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import { startSync, stopSync } from '../lib/cloudSync';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

// user: undefined = checking session, null = logged out, object = logged in
export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    apiFetch('/auth/me')
      .then(async ({ user: me }) => {
        setSyncing(true);
        try {
          await startSync(me.id);
        } finally {
          setSyncing(false);
        }
        setUser(me);
      })
      .catch(() => setUser(null));
  }, []);

  // Returns { error } if the session could not be closed cleanly (unsent changes); the user stays logged in.
  const logout = useCallback(async () => {
    try {
      await stopSync();
    } catch (err) {
      return { error: err.message };
    }
    await apiFetch('/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    return {};
  }, []);

  return (
    <AuthContext.Provider value={{ user, syncing, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
