// ─── Auth store (Zustand + persist) ──────────────────────────────────────────
// Global state for the currently logged-in user.
// "persist" saves the state to localStorage under the key "auth" so the
// session survives a page refresh without re-calling /api/auth/me.
//
// Shape: { user: User | null, token: string | null }
//
// Actions:
//   setAuth(user, token) — called after a successful login or register
//   logout()             — clears both fields; used on the Logout button
// ─────────────────────────────────────────────────────────────────────────────
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      token: null,

      // Store user + token after login/register
      setAuth: (user, token) => set({ user, token }),

      // Wipe state on logout (localStorage entry is also cleared by persist)
      logout: () => set({ user: null, token: null }),
    }),
    { name: 'auth' } // localStorage key
  )
);

export default useAuthStore;
