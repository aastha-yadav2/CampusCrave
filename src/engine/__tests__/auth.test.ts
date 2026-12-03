import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { isSupabaseConfigured, getSupabaseClient } from '../../lib/supabase.ts';
import type { CampusRecord, Profile } from '../../lib/supabase.ts';
import {
  canPerformIdentityAction,
  fetchActiveCampuses,
  fetchUserProfile,
  formatAuthErrorMessage,
  restoreSessionWithSupabase,
  shouldTriggerCampusOnboarding,
  signInWithSupabase,
  signOutWithSupabase,
  signUpWithSupabase,
  updateUserCampus,
  validateAuthInputs,
  type TypedSupabaseClient,
} from '../../lib/authService.ts';

function createMockProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    id: 'usr-123e4567-e89b-12d3-a456-426614174000',
    display_name: 'Aastha Sharma',
    initials: 'AS',
    avatar_bg: 'bg-brand-500 text-white font-bold',
    avatar_url: null,
    campus_id: null,
    primary_zone: null,
    role: 'student',
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

function createMockCampus(overrides: Partial<CampusRecord> = {}): CampusRecord {
  return {
    id: 'camp-11111111-1111-1111-1111-111111111111',
    slug: 'srhu-dehradun',
    name: 'SRHU Campus, Dehradun',
    university_name: 'Swami Rama Himalayan University',
    city: 'Dehradun',
    state: 'Uttarakhand',
    country: 'India',
    zones: ['Main Campus (Central Quad)', 'Hostel Block A & B'],
    is_active: true,
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

function createMockClient(handlers: {
  signUp?: (args: any) => Promise<any>;
  signInWithPassword?: (args: any) => Promise<any>;
  signOut?: () => Promise<any>;
  getSession?: () => Promise<any>;
  from?: (table: string) => any;
}): TypedSupabaseClient {
  return {
    auth: {
      signUp: handlers.signUp ?? (async () => ({ data: { user: null, session: null }, error: null })),
      signInWithPassword: handlers.signInWithPassword ?? (async () => ({ data: { user: null, session: null }, error: null })),
      signOut: handlers.signOut ?? (async () => ({ error: null })),
      getSession: handlers.getSession ?? (async () => ({ data: { session: null }, error: null })),
    },
    from: handlers.from ?? (() => {
      throw new Error('Unexpected table query');
    }),
  } as unknown as TypedSupabaseClient;
}

describe('Campus Crave — Phase 4.2 Auth & Profile Integration Suite', () => {
  describe('1. Signup, Login, Invalid Credentials, Logout & Email Confirmation', () => {
    test('Signup: creates account and returns session when auto-confirmed', async () => {
      const mockUser = { id: 'usr-1', email: 'aastha@srhu.edu.in' };
      const mockSession = { access_token: 'tok', user: mockUser };
      const client = createMockClient({
        signUp: async ({ email, options }) => {
          assert.strictEqual(email, 'aastha@srhu.edu.in');
          assert.strictEqual(options.data.full_name, 'Aastha Sharma');
          return { data: { user: mockUser, session: mockSession }, error: null };
        },
      });

      const res = await signUpWithSupabase(client, ' Aastha@srhu.edu.in ', 'secret123', 'Aastha Sharma');
      assert.strictEqual(res.success, true);
      assert.strictEqual(res.confirmationPending, false);
      assert.strictEqual(res.user?.id, 'usr-1');
    });

    test('Email confirmation flow: detects confirmationPending when session is null', async () => {
      const client = createMockClient({
        signUp: async () => ({
          data: { user: { id: 'usr-2', email: 'new@campus.edu' }, session: null },
          error: null,
        }),
      });

      const res = await signUpWithSupabase(client, 'new@campus.edu', 'secret123', 'New Student');
      assert.strictEqual(res.success, true);
      assert.strictEqual(res.confirmationPending, true);
      assert.strictEqual(res.session, null);
    });

    test('Login: signs in with valid email and password', async () => {
      const mockUser = { id: 'usr-1', email: 'aastha@srhu.edu.in' };
      const mockSession = { access_token: 'tok', user: mockUser };
      const client = createMockClient({
        signInWithPassword: async ({ email }) => {
          assert.strictEqual(email, 'aastha@srhu.edu.in');
          return { data: { user: mockUser, session: mockSession }, error: null };
        },
      });

      const res = await signInWithSupabase(client, 'aastha@srhu.edu.in', 'secret123');
      assert.strictEqual(res.success, true);
      assert.strictEqual(res.session?.access_token, 'tok');
    });

    test('Invalid credentials: returns friendly error message', async () => {
      const client = createMockClient({
        signInWithPassword: async () => ({
          data: { user: null, session: null },
          error: { message: 'Invalid login credentials' },
        }),
      });

      const res = await signInWithSupabase(client, 'aastha@srhu.edu.in', 'wrongpass');
      assert.strictEqual(res.success, false);
      assert.strictEqual(res.error, 'Incorrect email or password. Please double check and try again.');
    });

    test('Logout: invokes Supabase signOut cleanly', async () => {
      let called = false;
      const client = createMockClient({
        signOut: async () => {
          called = true;
          return { error: null };
        },
      });

      const res = await signOutWithSupabase(client);
      assert.strictEqual(called, true);
      assert.strictEqual(res.error, undefined);
    });
  });

  describe('2. Session Persistence After Refresh', () => {
    test('Restores existing session and user on page reload', async () => {
      const mockUser = { id: 'usr-1', email: 'aastha@srhu.edu.in' };
      const mockSession = { access_token: 'persisted-token', user: mockUser };
      const client = createMockClient({
        getSession: async () => ({ data: { session: mockSession }, error: null }),
      });

      const restored = await restoreSessionWithSupabase(client);
      assert.strictEqual(restored.session?.access_token, 'persisted-token');
      assert.strictEqual(restored.user?.id, 'usr-1');
      assert.strictEqual(restored.error, undefined);
    });
  });

  describe('3. Profile Loading & Missing Profile Handling', () => {
    test('Loads authenticated student profile cleanly', async () => {
      const profile = createMockProfile({ campus_id: 'camp-1' });
      const client = createMockClient({
        from: (table) => {
          assert.strictEqual(table, 'profiles');
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({ data: profile, error: null }),
              }),
            }),
          };
        },
      });

      const res = await fetchUserProfile(client, profile.id, 0);
      assert.strictEqual(res.missing, false);
      assert.strictEqual(res.error, undefined);
      assert.strictEqual(res.profile?.id, profile.id);
      assert.strictEqual(res.profile?.campus_id, 'camp-1');
    });

    test('Missing profile handling: flags missing=true after bounded retry without creating duplicates', async () => {
      let queryCount = 0;
      const client = createMockClient({
        from: (table) => {
          assert.strictEqual(table, 'profiles');
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => {
                  queryCount++;
                  return { data: null, error: null };
                },
              }),
            }),
          };
        },
      });

      const res = await fetchUserProfile(client, 'usr-missing', 0);
      assert.strictEqual(queryCount, 2);
      assert.strictEqual(res.profile, null);
      assert.strictEqual(res.missing, true);
      assert.ok(res.error?.includes('provisioned'));
    });
  });

  describe('4. Campus Selection & Update Persistence', () => {
    test('Campus selection: fetches active campuses from Supabase', async () => {
      const activeCampus = createMockCampus();
      const client = createMockClient({
        from: (table) => {
          assert.strictEqual(table, 'campuses');
          return {
            select: () => ({
              eq: (col: string, val: boolean) => {
                assert.strictEqual(col, 'is_active');
                assert.strictEqual(val, true);
                return {
                  order: async () => ({ data: [activeCampus], error: null }),
                };
              },
            }),
          };
        },
      });

      const res = await fetchActiveCampuses(client);
      assert.strictEqual(res.error, undefined);
      assert.strictEqual(res.campuses.length, 1);
      assert.strictEqual(res.campuses[0].id, activeCampus.id);
    });

    test('Campus update persistence: validates active campus and updates only permitted fields', async () => {
      const activeCampus = createMockCampus();
      let capturedPatch: Record<string, unknown> | null = null;
      const updatedProfile = createMockProfile({
        campus_id: activeCampus.id,
        primary_zone: 'Hostel Block A & B',
      });

      const client = createMockClient({
        from: (table) => {
          if (table === 'campuses') {
            return {
              select: () => ({
                eq: () => ({
                  eq: () => ({
                    maybeSingle: async () => ({ data: { id: activeCampus.id, is_active: true }, error: null }),
                  }),
                }),
              }),
            };
          }
          if (table === 'profiles') {
            return {
              update: (patch: Record<string, unknown>) => {
                capturedPatch = patch;
                return {
                  eq: (col: string, idVal: string) => {
                    assert.strictEqual(col, 'id');
                    assert.strictEqual(idVal, updatedProfile.id);
                    return {
                      select: () => ({
                        single: async () => ({ data: updatedProfile, error: null }),
                      }),
                    };
                  },
                };
              },
            };
          }
          throw new Error(`Unexpected table ${table}`);
        },
      });

      const res = await updateUserCampus(client, updatedProfile.id, activeCampus.id, 'Hostel Block A & B');
      assert.strictEqual(res.success, true);
      assert.strictEqual(res.profile?.campus_id, activeCampus.id);
      assert.strictEqual(res.profile?.primary_zone, 'Hostel Block A & B');
      assert.ok(capturedPatch !== null);
      assert.strictEqual('role' in capturedPatch, false);
      assert.strictEqual('id' in capturedPatch, false);
    });

    test('Onboarding trigger: only prompts when configured, signed in, profile loaded, and campus_id missing', () => {
      assert.strictEqual(shouldTriggerCampusOnboarding(true, { id: 'u1' }, { campus_id: null }), true);
      assert.strictEqual(shouldTriggerCampusOnboarding(true, { id: 'u1' }, { campus_id: 'c1' }), false);
      assert.strictEqual(shouldTriggerCampusOnboarding(true, null, null), false);
      assert.strictEqual(shouldTriggerCampusOnboarding(false, { id: 'u1' }, { campus_id: null }), false);
    });
  });

  describe('5. Protected Actions, Demo Mode & Supabase Unavailable States', () => {
    test('Protected action while logged out: blocks identity action when Supabase is configured', () => {
      const res = canPerformIdentityAction({ isConfigured: true, isAuthenticated: false });
      assert.strictEqual(res.allowed, false);
      assert.strictEqual(res.reason, 'AUTH_REQUIRED');

      const authedRes = canPerformIdentityAction({ isConfigured: true, isAuthenticated: true });
      assert.strictEqual(authedRes.allowed, true);
    });

    test('Demo mode without Supabase configuration: keeps prototype unblocked and client safe', () => {
      const configured = isSupabaseConfigured();
      assert.strictEqual(typeof configured, 'boolean');
      if (!configured) {
        assert.strictEqual(getSupabaseClient(), null);
      }
      const demoRes = canPerformIdentityAction({ isConfigured: false, isAuthenticated: false });
      assert.strictEqual(demoRes.allowed, true);
    });

    test('Supabase unavailable / error state: fails gracefully across auth, profile, and campus queries', async () => {
      const signInNull = await signInWithSupabase(null, 'a@b.com', '123456');
      assert.strictEqual(signInNull.success, false);
      assert.ok(signInNull.error?.includes('Demo Mode'));

      const profileNull = await fetchUserProfile(null, 'u1', 0);
      assert.strictEqual(profileNull.profile, null);
      assert.ok(profileNull.error);

      const errorClient = createMockClient({
        getSession: async () => {
          throw new Error('Network error');
        },
        from: () => ({
          select: () => ({
            eq: () => ({
              order: async () => ({ data: null, error: { message: 'Connection refused' } }),
            }),
          }),
        }),
      });

      const sessionErr = await restoreSessionWithSupabase(errorClient);
      assert.strictEqual(sessionErr.session, null);
      assert.strictEqual(sessionErr.error, 'Network error');

      const campusErr = await fetchActiveCampuses(errorClient);
      assert.deepStrictEqual(campusErr.campuses, []);
      assert.strictEqual(campusErr.error, 'Connection refused');
    });
  });

  describe('6. Input Validation & Error Formatting', () => {
    test('Validates email, password length, and signup display name', () => {
      assert.strictEqual(validateAuthInputs('', '123456', 'signin'), 'Please enter your email address.');
      assert.strictEqual(validateAuthInputs('bad-email', '123456', 'signin'), 'Please enter a valid email address (e.g. name@campus.edu).');
      assert.strictEqual(validateAuthInputs('a@b.edu', '123', 'signin'), 'Password must be at least 6 characters.');
      assert.strictEqual(validateAuthInputs('a@b.edu', '123456', 'signup', ''), 'Please enter your full name or nickname.');
      assert.strictEqual(validateAuthInputs('a@b.edu', '123456', 'signup', 'Aastha'), null);
    });

    test('Maps Supabase error messages to student-friendly copy', () => {
      assert.ok(formatAuthErrorMessage('Email not confirmed').includes('Check your inbox'));
      assert.ok(formatAuthErrorMessage('User already registered').includes('already exists'));
    });
  });
});
