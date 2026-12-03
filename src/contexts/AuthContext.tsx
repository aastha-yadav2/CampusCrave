import React, { createContext, useEffect, useState, useCallback, useRef } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured, Profile } from '../lib/supabase';
import {
  fetchUserProfile,
  restoreSessionWithSupabase,
  shouldTriggerCampusOnboarding,
  signInWithSupabase,
  signOutWithSupabase,
  signUpWithSupabase,
  updateUserCampus,
} from '../lib/authService';

export interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  profileMissing: boolean;
  profileError: string | null;
  loading: boolean;
  isConfigured: boolean;
  needsCampusOnboarding: boolean;
  signUp: (email: string, password: string, fullName?: string) => Promise<{ success: boolean; error?: string; confirmationPending?: boolean }>;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateCampus: (campusId: string, primaryZone?: string) => Promise<{ success: boolean; error?: string }>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileMissing, setProfileMissing] = useState<boolean>(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const isConfigured = isSupabaseConfigured();

  // Guard against race conditions and duplicate concurrent profile requests
  const profileFetchIdRef = useRef<number>(0);
  const inFlightUserIdRef = useRef<string | null>(null);

  const loadProfile = useCallback(async (userId: string, force = false): Promise<Profile | null> => {
    if (!supabase) return null;
    if (!force && inFlightUserIdRef.current === userId) {
      return null;
    }

    inFlightUserIdRef.current = userId;
    const currentFetchId = ++profileFetchIdRef.current;

    const result = await fetchUserProfile(supabase, userId);

    if (currentFetchId !== profileFetchIdRef.current) {
      return null;
    }

    inFlightUserIdRef.current = null;
    setProfile(result.profile);
    setProfileMissing(result.missing);
    setProfileError(result.error ?? null);

    return result.profile;
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) {
      setProfile(null);
      setProfileMissing(false);
      setProfileError(null);
      return;
    }
    await loadProfile(user.id, true);
  }, [user, loadProfile]);

  // Initialize session and subscribe once to Supabase auth state changes
  useEffect(() => {
    if (!supabase || !isConfigured) {
      setLoading(false);
      return;
    }

    let isMounted = true;
    let initialResolved = false;

    restoreSessionWithSupabase(supabase).then(async ({ session: initialSession, error }) => {
      if (!isMounted) return;
      if (error) {
        console.warn('Session restoration warning:', error);
      }

      setSession(initialSession);
      setUser(initialSession?.user ?? null);

      if (initialSession?.user) {
        await loadProfile(initialSession.user.id);
      }
      if (isMounted) {
        initialResolved = true;
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, currentSession) => {
      if (!isMounted) return;

      // Avoid duplicate profile fetch when INITIAL_SESSION fires alongside getSession()
      if (event === 'INITIAL_SESSION' && !initialResolved) {
        return;
      }

      setSession(currentSession);
      setUser(currentSession?.user ?? null);

      if (currentSession?.user) {
        await loadProfile(currentSession.user.id, event === 'SIGNED_IN' || event === 'USER_UPDATED');
      } else {
        profileFetchIdRef.current++;
        inFlightUserIdRef.current = null;
        setProfile(null);
        setProfileMissing(false);
        setProfileError(null);
      }

      if (isMounted) {
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [isConfigured, loadProfile]);

  const signUp = async (
    email: string,
    password: string,
    fullName?: string
  ): Promise<{ success: boolean; error?: string; confirmationPending?: boolean }> => {
    if (!isConfigured || !supabase) {
      return { success: false, error: 'Authentication service is not configured (Demo Mode).' };
    }

    const res = await signUpWithSupabase(supabase, email, password, fullName);
    if (!res.success) {
      return { success: false, error: res.error };
    }

    if (res.session && res.user) {
      setSession(res.session);
      setUser(res.user);
      await loadProfile(res.user.id, true);
    }

    return {
      success: true,
      confirmationPending: res.confirmationPending,
    };
  };

  const signIn = async (
    email: string,
    password: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (!isConfigured || !supabase) {
      return { success: false, error: 'Authentication service is not configured (Demo Mode).' };
    }

    const res = await signInWithSupabase(supabase, email, password);
    if (!res.success) {
      return { success: false, error: res.error };
    }

    if (res.session && res.user) {
      setSession(res.session);
      setUser(res.user);
      await loadProfile(res.user.id, true);
    }

    return { success: true };
  };

  const signOut = async (): Promise<void> => {
    await signOutWithSupabase(supabase);
    profileFetchIdRef.current++;
    inFlightUserIdRef.current = null;
    setSession(null);
    setUser(null);
    setProfile(null);
    setProfileMissing(false);
    setProfileError(null);
  };

  const updateCampus = async (
    campusId: string,
    primaryZone?: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (!isConfigured || !supabase) {
      return { success: false, error: 'Authentication is not configured.' };
    }
    if (!user) {
      return { success: false, error: 'You must be signed in to select a campus.' };
    }

    const res = await updateUserCampus(supabase, user.id, campusId, primaryZone);
    if (!res.success || !res.profile) {
      return { success: false, error: res.error || 'Failed to update campus.' };
    }

    setProfile(res.profile);
    setProfileMissing(false);
    setProfileError(null);
    return { success: true };
  };

  const needsCampusOnboarding = shouldTriggerCampusOnboarding(isConfigured, user, profile);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        profileMissing,
        profileError,
        loading,
        isConfigured,
        needsCampusOnboarding,
        signUp,
        signIn,
        signOut,
        refreshProfile,
        updateCampus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
