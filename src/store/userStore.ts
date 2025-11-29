import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UserState {
  user: { id: string; username: string } | null;
  token: string | null;
  setUser: (user: { id: string; username: string } | null) => void;
  setToken: (token: string | null) => void;
  logout: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      setUser: (user) => set({ user }),
      setToken: (token) => set({ token }),
      logout: () => set({ user: null, token: null })
    }),
    {
      name: 'user-storage', // unique name for localStorage
      partialize: (state) => ({
        token: state.token
      })
    }
  )
);
