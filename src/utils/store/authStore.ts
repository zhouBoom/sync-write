import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { generateUsername, generatePassword } from '../auth-utils';

interface AuthState {
  user: { id: string; username: string } | null;
  token: string | null;
  credentials: { username: string; password: string } | null;
  login: (token: string, user: { id: string; username: string }) => void;
  logout: () => void;
  generateCredentials: () => { username: string; password: string };
}

const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      credentials: null,
      login: (token, user) => {
        set({ token, user });
      },
      logout: () => {
        set({ token: null, user: null });
      },
      generateCredentials: () => {
        const username = generateUsername();
        const password = generatePassword();
        set({ credentials: { username, password } });
        return { username, password };
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        credentials: state.credentials
      })
    }
  )
);

export default useAuthStore;