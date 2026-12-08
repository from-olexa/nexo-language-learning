import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { setCloudUser, pullAll, pushAllExisting } from '../lib/cloudSync';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  // undefined = still checking session; null = not logged in; object = logged in
  const [user, setUser] = useState(undefined);
  const [syncing, setSyncing] = useState(false);
  const userRef = useRef(null);

  const doSync = useCallback(async (uid) => {
    setSyncing(true);
    try { await pullAll(uid); } catch (e) { console.error('[cloud] auto-sync error', e.message); }
    finally { setSyncing(false); }
  }, []);

  useEffect(() => {
    if (!supabase) { setUser(null); return; }

    // Restore session on page load and pull latest data from cloud
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      const u = session?.user ?? null;
      setCloudUser(u?.id ?? null);
      userRef.current = u;
      if (u) {
        setSyncing(true);
        try { await pullAll(u.id); } finally { setSyncing(false); }
      }
      setUser(u);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      // Only handle SIGNED_OUT here; SIGNED_IN is handled by signIn/signUp explicitly
      if (event === 'SIGNED_OUT') {
        setCloudUser(null);
        userRef.current = null;
        setUser(null);
      }
    });

    // Auto-pull when the tab regains visibility (e.g. switching back from mobile)
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && userRef.current) {
        doSync(userRef.current.id);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      subscription.unsubscribe();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [doSync]);

  const signIn = useCallback(async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error };
    setCloudUser(data.user.id);
    userRef.current = data.user;
    setSyncing(true);
    try { await pullAll(data.user.id); } finally { setSyncing(false); }
    setUser(data.user);
    return { data };
  }, []);

  const signUp = useCallback(async (email, password) => {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return { error };
    // Some Supabase projects require email confirmation before user is active
    if (data.user && !data.user.email_confirmed_at && data.session === null) {
      return { needsConfirmation: true };
    }
    if (data.user) {
      setCloudUser(data.user.id);
      setSyncing(true);
      try { await pushAllExisting(data.user.id); } finally { setSyncing(false); }
      setUser(data.user);
    }
    return { data };
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setCloudUser(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, syncing, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
