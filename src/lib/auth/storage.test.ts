import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { authStorage, AUTH_SESSION_KEY, AUTH_REMEMBER_KEY } from "./storage";

describe("authStorage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('setItem with mode "local" writes to localStorage and clears sessionStorage', () => {
    window.sessionStorage.setItem(AUTH_SESSION_KEY, "stale");
    authStorage.setItem(AUTH_SESSION_KEY, "token", "local");

    expect(window.localStorage.getItem(AUTH_SESSION_KEY)).toBe("token");
    expect(window.sessionStorage.getItem(AUTH_SESSION_KEY)).toBeNull();
  });

  it('setItem with mode "session" writes to sessionStorage and clears localStorage', () => {
    window.localStorage.setItem(AUTH_SESSION_KEY, "stale");
    authStorage.setItem(AUTH_SESSION_KEY, "token", "session");

    expect(window.sessionStorage.getItem(AUTH_SESSION_KEY)).toBe("token");
    expect(window.localStorage.getItem(AUTH_SESSION_KEY)).toBeNull();
  });

  it("getItem falls back to sessionStorage when localStorage is empty", () => {
    window.sessionStorage.setItem(AUTH_SESSION_KEY, "session-token");
    expect(authStorage.getItem(AUTH_SESSION_KEY)).toBe("session-token");
  });

  it("getItem prefers localStorage when both hold the key", () => {
    window.localStorage.setItem(AUTH_SESSION_KEY, "local-token");
    window.sessionStorage.setItem(AUTH_SESSION_KEY, "session-token");
    expect(authStorage.getItem(AUTH_SESSION_KEY)).toBe("local-token");
  });

  it("removeItem clears both stores", () => {
    window.localStorage.setItem(AUTH_SESSION_KEY, "a");
    window.sessionStorage.setItem(AUTH_SESSION_KEY, "b");
    authStorage.removeItem(AUTH_SESSION_KEY);
    expect(window.localStorage.getItem(AUTH_SESSION_KEY)).toBeNull();
    expect(window.sessionStorage.getItem(AUTH_SESSION_KEY)).toBeNull();
  });

  it('clearAuth clears the session key from both stores and sets the remember flag to "0"', () => {
    window.localStorage.setItem(AUTH_SESSION_KEY, "a");
    window.sessionStorage.setItem(AUTH_SESSION_KEY, "b");
    window.localStorage.setItem(AUTH_REMEMBER_KEY, "1");

    authStorage.clearAuth();

    expect(window.localStorage.getItem(AUTH_SESSION_KEY)).toBeNull();
    expect(window.sessionStorage.getItem(AUTH_SESSION_KEY)).toBeNull();
    // Sign-out must leave an explicit opt-out flag so a later auto sign-in
    // cannot silently re-enable "remember me".
    expect(window.localStorage.getItem(AUTH_REMEMBER_KEY)).toBe("0");
    expect(window.sessionStorage.getItem(AUTH_REMEMBER_KEY)).toBe("0");
  });

  it("getMode reports which store holds the key", () => {
    expect(authStorage.getMode(AUTH_SESSION_KEY)).toBeNull();

    window.localStorage.setItem(AUTH_SESSION_KEY, "a");
    expect(authStorage.getMode(AUTH_SESSION_KEY)).toBe("local");

    window.localStorage.removeItem(AUTH_SESSION_KEY);
    window.sessionStorage.setItem(AUTH_SESSION_KEY, "b");
    expect(authStorage.getMode(AUTH_SESSION_KEY)).toBe("session");
  });

  it("setRemember persists the remember preference in the chosen store", () => {
    authStorage.setRemember(true, "session");
    expect(window.sessionStorage.getItem(AUTH_REMEMBER_KEY)).toBe("1");
    expect(window.localStorage.getItem(AUTH_REMEMBER_KEY)).toBeNull();

    authStorage.setRemember(false, "local");
    expect(window.localStorage.getItem(AUTH_REMEMBER_KEY)).toBe("0");
    expect(window.sessionStorage.getItem(AUTH_REMEMBER_KEY)).toBeNull();
  });

  it("getRemember defaults to true when nothing is stored (product default)", () => {
    expect(authStorage.getRemember()).toBe(true);
    window.localStorage.setItem(AUTH_REMEMBER_KEY, "0");
    expect(authStorage.getRemember()).toBe(false);
    window.localStorage.setItem(AUTH_REMEMBER_KEY, "1");
    expect(authStorage.getRemember()).toBe(true);
  });
});
