import { createContext, useContext } from "react";
import type { AuthUser } from "../api";

export interface AuthState {
  user: AuthUser | null;
  logout: () => void;
}

export const AuthContext = createContext<AuthState>({ user: null, logout: () => {} });
export const useAuth = () => useContext(AuthContext);
