// @context: Auth storage adapter — single source of truth for where auth state lives
// @purpose: Wraps localStorage/sessionStorage so "Remember me" picks the store and
//           sign-out always clears both (no orphaned session survives a mode switch).
// @behavior: getItem prefers localStorage then falls back to sessionStorage;
//           setItem writes only to the chosen store and evicts the other;
//           clearAuth removes session material and stamps an explicit sign-out flag.
// @invariant: Never store tokens anywhere else — AuthContext and supabaseAuth go through this.

export const AUTH_SESSION_KEY = "citadel-auth-session";
export const AUTH_REMEMBER_KEY = "citadel-auth-remember";
export const AUTH_MODE_KEY = "citadel-mode";

export type StorageMode = "local" | "session";

function local(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function session(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export const authStorage = {
  getItem(key: string): string | null {
    return local()?.getItem(key) ?? session()?.getItem(key) ?? null;
  },

  setItem(key: string, value: string, mode: StorageMode): void {
    const target = mode === "local" ? local() : session();
    const other = mode === "local" ? session() : local();
    other?.removeItem(key);
    target?.setItem(key, value);
  },

  removeItem(key: string): void {
    local()?.removeItem(key);
    session()?.removeItem(key);
  },

  getMode(key: string): StorageMode | null {
    if (local()?.getItem(key) !== null && local()?.getItem(key) !== undefined)
      return "local";
    if (
      session()?.getItem(key) !== null &&
      session()?.getItem(key) !== undefined
    )
      return "session";
    return null;
  },

  /** Removes all auth material and leaves an explicit "remember = off" flag. */
  clearAuth(): void {
    this.removeItem(AUTH_SESSION_KEY);
    // A bare remove would let a later default-true getRemember() silently
    // resurrect "remember me" after the user signed out. Stamp the opt-out.
    local()?.setItem(AUTH_REMEMBER_KEY, "0");
    session()?.setItem(AUTH_REMEMBER_KEY, "0");
  },

  setRemember(remember: boolean, mode: StorageMode): void {
    this.setItem(AUTH_REMEMBER_KEY, remember ? "1" : "0", mode);
  },

  /** Product default is "remember me" checked, so absence means true. */
  getRemember(): boolean {
    const raw = this.getItem(AUTH_REMEMBER_KEY);
    if (raw === null) return true;
    return raw === "1";
  },
};
