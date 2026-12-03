import type { Session, SupabaseClient, User } from '@supabase/supabase-js';
import type { CampusRecord, Database, Profile } from './supabase.ts';

export type TypedSupabaseClient = SupabaseClient<Database>;

export interface AuthActionResult {
  success: boolean;
  error?: string;
  confirmationPending?: boolean;
  session?: Session | null;
  user?: User | null;
}

export interface ProfileFetchResult {
  profile: Profile | null;
  missing: boolean;
  error?: string;
}

export interface CampusListResult {
  campuses: CampusRecord[];
  error?: string;
}

export interface CampusUpdateResult {
  success: boolean;
  profile?: Profile;
  error?: string;
}

export function validateAuthInputs(
  email: string,
  password: string,
  mode: 'signin' | 'signup',
  fullName?: string
): string | null {
  const trimmedEmail = email.trim();
  if (!trimmedEmail) {
    return 'Please enter your email address.';
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmedEmail)) {
    return 'Please enter a valid email address (e.g. name@campus.edu).';
  }
  if (!password) {
    return 'Please enter a password.';
  }
  if (password.length < 6) {
    return 'Password must be at least 6 characters.';
  }
  if (mode === 'signup' && (!fullName || !fullName.trim())) {
    return 'Please enter your full name or nickname.';
  }
  return null;
}

/**
 * Normalizes Supabase auth errors into student-friendly UI messages.
 */
export function formatAuthErrorMessage(msg: string): string {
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
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Unable to reach authentication server. Please check your connection and try again.';
  }
  return msg;
}

export async function signUpWithSupabase(
  client: TypedSupabaseClient | null,
  email: string,
  password: string,
  fullName?: string
): Promise<AuthActionResult> {
  if (!client) {
    return { success: false, error: 'Authentication service is not configured (Demo Mode).' };
  }

  const validationError = validateAuthInputs(email, password, 'signup', fullName);
  if (validationError) {
    return { success: false, error: validationError };
  }

  try {
    const cleanEmail = email.trim().toLowerCase();
    const trimmedName = fullName?.trim() || cleanEmail.split('@')[0];

    const { data, error } = await client.auth.signUp({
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

    const confirmationPending = !!data.user && !data.session;

    return {
      success: true,
      confirmationPending,
      session: data.session ?? null,
      user: data.user ?? null,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'An unexpected error occurred during signup.';
    return { success: false, error: formatAuthErrorMessage(message) };
  }
}

export async function signInWithSupabase(
  client: TypedSupabaseClient | null,
  email: string,
  password: string
): Promise<AuthActionResult> {
  if (!client) {
    return { success: false, error: 'Authentication service is not configured (Demo Mode).' };
  }

  const validationError = validateAuthInputs(email, password, 'signin');
  if (validationError) {
    return { success: false, error: validationError };
  }

  try {
    const cleanEmail = email.trim().toLowerCase();
    const { data, error } = await client.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error) {
      return { success: false, error: formatAuthErrorMessage(error.message) };
    }

    return {
      success: true,
      session: data.session ?? null,
      user: data.user ?? null,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'An unexpected error occurred during sign in.';
    return { success: false, error: formatAuthErrorMessage(message) };
  }
}

export async function signOutWithSupabase(client: TypedSupabaseClient | null): Promise<{ error?: string }> {
  if (!client) return {};
  try {
    const { error } = await client.auth.signOut();
    if (error) return { error: error.message };
    return {};
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Sign out failed.' };
  }
}

export async function restoreSessionWithSupabase(
  client: TypedSupabaseClient | null
): Promise<{ session: Session | null; user: User | null; error?: string }> {
  if (!client) {
    return { session: null, user: null };
  }
  try {
    const { data, error } = await client.auth.getSession();
    if (error) {
      return { session: null, user: null, error: error.message };
    }
    return {
      session: data.session ?? null,
      user: data.session?.user ?? null,
    };
  } catch (err: unknown) {
    return {
      session: null,
      user: null,
      error: err instanceof Error ? err.message : 'Could not restore session.',
    };
  }
}

/**
 * Fetches the authenticated user's profile.
 * Relies on the database trigger `on_auth_user_created` for provisioning; never creates duplicate profiles.
 */
export async function fetchUserProfile(
  client: TypedSupabaseClient | null,
  userId: string,
  retryDelayMs = 400
): Promise<ProfileFetchResult> {
  if (!client) {
    return { profile: null, missing: false, error: 'Supabase client is unavailable.' };
  }

  try {
    const { data, error } = await client
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      return { profile: null, missing: false, error: error.message };
    }

    if (data) {
      return { profile: data, missing: false };
    }

    // Trigger may still be committing right after signup; perform one bounded retry
    if (retryDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    }

    const retry = await client
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (retry.error) {
      return { profile: null, missing: false, error: retry.error.message };
    }

    if (!retry.data) {
      return {
        profile: null,
        missing: true,
        error: 'Your student profile is still being provisioned or could not be found.',
      };
    }

    return { profile: retry.data, missing: false };
  } catch (err: unknown) {
    return {
      profile: null,
      missing: false,
      error: err instanceof Error ? err.message : 'Failed to fetch user profile.',
    };
  }
}

export async function fetchActiveCampuses(
  client: TypedSupabaseClient | null
): Promise<CampusListResult> {
  if (!client) {
    return { campuses: [], error: 'Supabase client is unavailable.' };
  }

  try {
    const { data, error } = await client
      .from('campuses')
      .select('*')
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (error) {
      return { campuses: [], error: error.message };
    }

    return { campuses: data ?? [] };
  } catch (err: unknown) {
    return {
      campuses: [],
      error: err instanceof Error ? err.message : 'Failed to load active campuses.',
    };
  }
}

/**
 * Updates only permitted campus fields on the authenticated user's own profile.
 * Never modifies `id` or `role`.
 */
export async function updateUserCampus(
  client: TypedSupabaseClient | null,
  userId: string,
  campusId: string,
  primaryZone?: string
): Promise<CampusUpdateResult> {
  if (!client) {
    return { success: false, error: 'Authentication is not configured.' };
  }
  if (!userId) {
    return { success: false, error: 'You must be signed in to select a campus.' };
  }
  if (!campusId) {
    return { success: false, error: 'Please select a valid campus.' };
  }

  try {
    const { data: campusRecord, error: campusError } = await client
      .from('campuses')
      .select('id, is_active')
      .eq('id', campusId)
      .eq('is_active', true)
      .maybeSingle();

    if (campusError || !campusRecord) {
      return { success: false, error: 'Selected campus is not currently active or recognized.' };
    }

    const { data, error } = await client
      .from('profiles')
      .update({
        campus_id: campusId,
        primary_zone: primaryZone || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId)
      .select('*')
      .single();

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, profile: data };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to update campus.',
    };
  }
}

export function shouldTriggerCampusOnboarding(
  isConfigured: boolean,
  user: { id: string } | null,
  profile: { campus_id: string | null } | null
): boolean {
  return Boolean(isConfigured && user && profile && !profile.campus_id);
}

/**
 * Determines whether an identity-requiring action (e.g. joining or creating a pool)
 * can proceed or requires authentication first.
 * In Demo Mode (!isConfigured), prototype exploration remains unblocked.
 */
export function canPerformIdentityAction(params: {
  isConfigured: boolean;
  isAuthenticated: boolean;
}): { allowed: boolean; reason?: 'AUTH_REQUIRED' } {
  if (!params.isConfigured) {
    return { allowed: true };
  }
  if (params.isAuthenticated) {
    return { allowed: true };
  }
  return { allowed: false, reason: 'AUTH_REQUIRED' };
}
