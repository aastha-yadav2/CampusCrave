import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured, Profile } from '../lib/supabase';

export interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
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
  const [loading, setLoading] = useState<boolean>(true);
  const isConfigured = isSupabaseConfigured();

  // Guard against race conditions from concurrent profile requests
  const profileFetchIdRef = useRef<number>(0);

  const fetchProfile = useCallback(async (userId: string): Promise<Profile | null> => {
    if (!supabase) return null;
    const currentFetchId = ++profileFetchIdRef.current;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (currentFetchId !== profileFetchIdRef.current) {
        // Discard result if newer request has been triggered
        return null;
      }

      if (error) {
        console.warn('Could not fetch profile:', error.message);
        return null;
      }

      if (!data) {
        // In case trigger is still running in background right after signup, do one short retry
        await new Promise((resolve) => setTimeout(resolve, 400));
        if (currentFetchId !== profileFetchIdRef.current) return null;

        const retry = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .maybeSingle();

        if (retry.data && currentFetchId === profileFetchIdRef.current) {
          setProfile(retry.data);
          return retry.data;
        }
        return null;
      }

      setProfile(data);
      return data;
    } catch (err) {
      console.error('Error fetching profile:', err);
      return null;
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) {
      setProfile(null);
      return;
    }
    await fetchProfile(user.id);
  }, [user, fetchProfile]);

  // Initialize and listen to Auth state changes
  useEffect(() => {
    if (!supabase || !isConfigured) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    // Check active session on initial load
    supabase.auth.getSession().then(({ data: { session: initialSession }, error }) => {
      if (!isMounted) return;
      if (error) {
        console.warn('Error retrieving session:', error.message);
      }
      setSession(initialSession);
      setUser(initialSession?.user ?? null);
      if (initialSession?.user) {
        fetchProfile(initialSession.user.id).finally(() => {
          if (isMounted) setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });

    // Listen to reactive auth state events
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, currentSession) => {
      if (!isMounted) return;
      setSession(currentSession);
      setUser(currentSession?.user ?? null);

      if (currentSession?.user) {
        await fetchProfile(currentSession.user.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [isConfigured, fetchProfile]);

  const signUp = async (
    email: string,
    password: string,
    fullName?: string
  ): Promise<{ success: boolean; error?: string; confirmationPending?: boolean }> => {
    if (!supabase || !isConfigured) {
      return { success: false, error: 'Authentication service is not configured (Demo Mode).' };
    }

    try {
      const cleanEmail = email.trim().toLowerCase();
      const trimmedName = fullName?.trim() || cleanEmail.split('@')[0];

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
            name: trimmedName,
          },
        },
      });

      if (error) {
        return { success: false, error: formatAuthErrorMessage(error.message) };
      }

      // Check whether email confirmation is required by Supabase project settings
      const confirmationPending = !!data.user && !data.session;

      if (data.session && data.user) {
        setSession(data.session);
        setUser(data.user);
        await fetchProfile(data.user.id);
      }

      return {
        success: true,
        confirmationPending,
      };
    } catch (err: any) {
      return { success: false, error: err?.message || 'An unexpected error occurred during signup.' };
    }
  };

  const signIn = async (
    email: string,
    password: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (!supabase || !isConfigured) {
      return { success: false, error: 'Authentication service is not configured (Demo Mode).' };
    }

    try {
      const cleanEmail = email.trim().toLowerCase();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        return { success: false, error: formatAuthErrorMessage(error.message) };
      }

      if (data.session && data.user) {
        setSession(data.session);
        setUser(data.user);
        await fetchProfile(data.user.id);
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'An unexpected error occurred during sign in.' };
    }
  };

  const signOut = async (): Promise<void> => {
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.warn('Signout warning:', err);
      }
    }
    setSession(null);
    setUser(null);
    setProfile(null);
  };

  const updateCampus = async (
    campusId: string,
    primaryZone?: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (!supabase || !isConfigured) {
      return { success: false, error: 'Authentication is not configured.' };
    }

    if (!user) {
      return { success: false, error: 'You must be signed in to select a campus.' };
    }

    try {
      // Validate campus exists and is active
      const { data: campusRecord, error: campusError } = await supabase
        .from('campuses')
        .select('id, is_active')
        .eq('id', campusId)
        .eq('is_active', true)
        .maybeSingle();

      if (campusError || !campusRecord) {
        return { success: false, error: 'Selected campus is not currently active or recognized.' };
      }

      // Update strictly permitted fields (campus_id, primary_zone)
      const { data, error } = await supabase
        .from('profiles')
        .update({
          campus_id: campusId,
          primary_zone: primaryZone || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id)
        .select('*')
        .single();

      if (error) {
        return { success: false, error: error.message };
      }

      setProfile(data);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to update campus.' };
    }
  };

  // Flag indicating student has logged in but hasn't picked their campus yet
  const needsCampusOnboarding = isConfigured && !!user && !!profile && !profile.campus_id;

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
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

/**
 * Normalizes Supabase auth errors into student-friendly UI messages
 */
function formatAuthErrorMessage(msg: string): string {
  const lower = msg.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please double check and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email address before signing in. Check your inbox for the confirmation link.';
  }
  if (lower.includes('user already registered')) {
    return 'An account already exists with this email address. Please sign in instead.';
  }
  if (lower.includes('password should be at least')) {
    return 'Password is too short. Please choose a password with at least 6 characters.';
  }
  if (lower.includes('valid email')) {
    return 'Please provide a valid campus or personal email address.';
  }
  return msg;
}
