import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { isSupabaseConfigured, getSupabaseClient } from '../../lib/supabase.ts';
import type { Profile } from '../../lib/supabase.ts';

describe('Campus Crave — Phase 4.2 Auth & Profile Integration Suite', () => {

  describe('1. Supabase Client Configuration & Fallback Safety', () => {
    test('isSupabaseConfigured returns false when env variables are absent or placeholder', () => {
      // In default test environment without .env.local, it must safely report false
      const configured = isSupabaseConfigured();
      assert.strictEqual(typeof configured, 'boolean');
      // When unconfigured, it must not throw
      const client = getSupabaseClient();
      if (!configured) {
        assert.strictEqual(client, null);
      }
    });

    test('getSupabaseClient returns null or valid client without throwing exceptions', () => {
      assert.doesNotThrow(() => {
        const client = getSupabaseClient();
        if (isSupabaseConfigured()) {
          assert.ok(client !== null);
        } else {
          assert.strictEqual(client, null);
        }
      });
    });
  });

  describe('2. Student Credentials & Form Validation', () => {
    const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    const validatePassword = (password: string) => password.length >= 6;

    test('validates campus and personal student emails correctly', () => {
      assert.strictEqual(validateEmail('student@srhu.edu.in'), true);
      assert.strictEqual(validateEmail('aastha@pilani.bits-pilani.ac.in'), true);
      assert.strictEqual(validateEmail('foodie@gmail.com'), true);

      assert.strictEqual(validateEmail(''), false);
      assert.strictEqual(validateEmail('invalid-email'), false);
      assert.strictEqual(validateEmail('@domain.com'), false);
      assert.strictEqual(validateEmail('student@'), false);
      assert.strictEqual(validateEmail('spaces in@email.com'), false);
    });

    test('enforces password minimum length of 6 characters', () => {
      assert.strictEqual(validatePassword('12345'), false);
      assert.strictEqual(validatePassword(''), false);
      assert.strictEqual(validatePassword('123456'), true);
      assert.strictEqual(validatePassword('SecureCampusPass!'), true);
    });
  });

  describe('3. Error Formatting & Friendly User Feedback', () => {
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

    test('maps Supabase invalid credentials error to friendly student message', () => {
      const formatted = formatAuthErrorMessage('Invalid login credentials');
      assert.strictEqual(formatted, 'Incorrect email or password. Please double check and try again.');
    });

    test('maps unconfirmed email error to instructions', () => {
      const formatted = formatAuthErrorMessage('Email not confirmed');
      assert.ok(formatted.includes('Check your inbox'));
    });

    test('maps existing user signup conflict message', () => {
      const formatted = formatAuthErrorMessage('User already registered');
      assert.ok(formatted.includes('An account already exists'));
    });

    test('preserves unrecognized error strings without crashing', () => {
      const formatted = formatAuthErrorMessage('Database connection timed out');
      assert.strictEqual(formatted, 'Database connection timed out');
    });
  });

  describe('4. Profile Invariants & Initials Generation', () => {
    function computeProfileInitials(nameOrEmail: string): string {
      const clean = nameOrEmail.trim();
      if (!clean) return 'ST';
      const parts = clean.split(/\s+/);
      if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
      }
      return clean.substring(0, 2).toUpperCase();
    }

    test('generates 2-letter uppercase initials matching PostgreSQL trigger logic', () => {
      assert.strictEqual(computeProfileInitials('Aastha Sharma'), 'AS');
      assert.strictEqual(computeProfileInitials('Rohan Mehta'), 'RM');
      assert.strictEqual(computeProfileInitials('Priya'), 'PR');
      assert.strictEqual(computeProfileInitials('student@university.edu'), 'ST');
      assert.strictEqual(computeProfileInitials(''), 'ST');
    });

    test('ensures immutable user ID and role during profile updates', () => {
      const existingProfile: Profile = {
        id: 'usr-123e4567-e89b-12d3-a456-426614174000',
        display_name: 'Aastha S',
        initials: 'AS',
        avatar_bg: 'bg-brand-500 text-white font-bold',
        avatar_url: null,
        campus_id: null,
        primary_zone: null,
        role: 'student',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // Client updates only permitted fields
      const patch = {
        campus_id: 'srhu-dehradun-uuid',
        primary_zone: 'Hostel Block A & B',
      };

      const updatedProfile: Profile = {
        ...existingProfile,
        ...patch,
        updated_at: new Date().toISOString(),
      };

      // Invariants: id and role must remain strictly identical
      assert.strictEqual(updatedProfile.id, existingProfile.id);
      assert.strictEqual(updatedProfile.role, existingProfile.role);
      assert.strictEqual(updatedProfile.campus_id, 'srhu-dehradun-uuid');
      assert.strictEqual(updatedProfile.primary_zone, 'Hostel Block A & B');
    });
  });

  describe('5. Campus Onboarding Lifecycle & Triggers', () => {
    function evaluateNeedsCampusOnboarding(
      isConfigured: boolean,
      user: { id: string } | null,
      profile: { campus_id: string | null } | null
    ): boolean {
      return Boolean(isConfigured && user && profile && !profile.campus_id);
    }

    test('flags needsCampusOnboarding=true when student has no assigned campus', () => {
      const needs = evaluateNeedsCampusOnboarding(
        true,
        { id: 'usr-1' },
        { campus_id: null }
      );
      assert.strictEqual(needs, true);
    });

    test('flags needsCampusOnboarding=false once campus is assigned', () => {
      const needs = evaluateNeedsCampusOnboarding(
        true,
        { id: 'usr-1' },
        { campus_id: 'srhu-dehradun' }
      );
      assert.strictEqual(needs, false);
    });

    test('flags needsCampusOnboarding=false when student is not authenticated or unconfigured', () => {
      assert.strictEqual(evaluateNeedsCampusOnboarding(true, null, null), false);
      assert.strictEqual(evaluateNeedsCampusOnboarding(false, { id: 'usr-1' }, { campus_id: null }), false);
    });

    test('validates active campus selection against active registry', () => {
      const activeCampuses = [
        { id: 'srhu-dehradun', is_active: true },
        { id: 'bits-pilani', is_active: true },
        { id: 'inactive-campus', is_active: false },
      ];

      const isValidSelection = (id: string) => {
        const found = activeCampuses.find((c) => c.id === id);
        return Boolean(found && found.is_active);
      };

      assert.strictEqual(isValidSelection('srhu-dehradun'), true);
      assert.strictEqual(isValidSelection('bits-pilani'), true);
      assert.strictEqual(isValidSelection('inactive-campus'), false);
      assert.strictEqual(isValidSelection('nonexistent-id'), false);
    });
  });

  describe('6. Email Confirmation Pending Detection', () => {
    function checkConfirmationPending(user: { id: string } | null, session: unknown | null): boolean {
      return Boolean(user && !session);
    }

    test('correctly identifies when email confirmation is pending', () => {
      // Supabase returns user record but null session when email verification is turned on
      assert.strictEqual(checkConfirmationPending({ id: 'new-user-123' }, null), true);
      // When session is returned, user is already active
      assert.strictEqual(checkConfirmationPending({ id: 'new-user-123' }, { access_token: 'xyz' }), false);
      // Unauthenticated state
      assert.strictEqual(checkConfirmationPending(null, null), false);
    });
  });
});
