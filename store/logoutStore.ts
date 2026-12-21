import { create } from "zustand";

type LogoutRequest = { title?: string; message?: string; onConfirm?: () => void | Promise<void> };

type LogoutState = {
  request: LogoutRequest | null;
  ask: (request?: LogoutRequest) => void;
  cancel: () => void;
};

export const useLogoutStore = create<LogoutState>((set) => ({
  request: null,
  ask: (request = {}) => set({ request }),
  cancel: () => set({ request: null }),
}));

/** Opens the "Log out?" confirmation. Without onConfirm it signs out of the account and goes to the login page. */
export const askLogout = (request?: LogoutRequest) => useLogoutStore.getState().ask(request);
