import { create } from "zustand";
import { getServices, type User } from "../services";

interface AuthState {
  user: User | null;
  busy: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: getServices().currentUser(),
  busy: false,
  error: null,

  login: async (email, password) => {
    set({ busy: true, error: null });
    try {
      const user = await getServices().login(email, password);
      set({ user, busy: false });
      return true;
    } catch (e) {
      set({ busy: false, error: e instanceof Error ? e.message : "Error de acceso" });
      return false;
    }
  },

  register: async (name, email, password) => {
    set({ busy: true, error: null });
    try {
      const user = await getServices().register(name, email, password);
      set({ user, busy: false });
      return true;
    } catch (e) {
      set({ busy: false, error: e instanceof Error ? e.message : "Error de registro" });
      return false;
    }
  },

  logout: async () => {
    await getServices().logout();
    set({ user: null });
  },

  clearError: () => set({ error: null }),
}));
