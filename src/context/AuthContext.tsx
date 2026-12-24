import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { claimGuestDataForCurrentUser, signOutUser } from '../services/authService';
import { fetchUserProfile } from '../services/profileService';
import type { UserProfile } from '../types/auth';
import { useScript } from './ScriptContext';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isPasswordRecovery: boolean;
  clearPasswordRecovery: () => void;
  refreshProfile: () => Promise<UserProfile | null>;
  setProfileState: (next: UserProfile | null) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { setScript } = useScript();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const claimedForUserRef = useRef<string | null>(null);

  const loadProfileForUser = useCallback(
    async (userId: string, shouldClaimGuest: boolean): Promise<UserProfile | null> => {
      try {
        if (shouldClaimGuest && claimedForUserRef.current !== userId) {
          claimedForUserRef.current = userId;
          await claimGuestDataForCurrentUser();
        }
        const loaded = await fetchUserProfile(userId);
        setProfile(loaded);
        if (loaded?.preferred_lang) {
          setScript(loaded.preferred_lang);
        }
        return loaded;
      } catch {
        return null;
      }
    },
    [setScript]
  );

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    const client = supabase;
    let active = true;

    const init = async () => {
      try {
        const { data } = await client.auth.getSession();
        if (!active) return;

        setSession(data.session);
        if (data.session?.user) {
          await loadProfileForUser(data.session.user.id, true);
        } else {
          setProfile(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void init();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;

      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }

      setSession(nextSession);

      if (nextSession?.user) {
        const shouldClaim = event === 'SIGNED_IN' || event === 'INITIAL_SESSION';
        void loadProfileForUser(nextSession.user.id, shouldClaim);
      } else {
        claimedForUserRef.current = null;
        setProfile(null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadProfileForUser]);

  const refreshProfile = useCallback(async () => {
    const userId = session?.user?.id;
    if (!userId) return null;
    return loadProfileForUser(userId, false);
  }, [loadProfileForUser, session?.user?.id]);

  const signOut = useCallback(async () => {
    await signOutUser();
    claimedForUserRef.current = null;
    setSession(null);
    setProfile(null);
    setIsPasswordRecovery(false);
  }, []);

  const clearPasswordRecovery = useCallback(() => {
    setIsPasswordRecovery(false);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      loading,
      isAuthenticated: Boolean(session?.user),
      isAdmin: profile?.role === 'admin',
      isPasswordRecovery,
      clearPasswordRecovery,
      refreshProfile,
      setProfileState: setProfile,
      signOut,
    }),
    [
      clearPasswordRecovery,
      isPasswordRecovery,
      loading,
      profile,
      refreshProfile,
      session,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth faqat AuthProvider ichida ishlatilishi kerak');
  }
  return ctx;
}
