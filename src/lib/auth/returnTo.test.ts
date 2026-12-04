import { describe, it, expect } from "vitest";
import { sanitizeReturnTo } from "./returnTo";

describe("sanitizeReturnTo", () => {
  it("returns null for null, undefined and empty string", () => {
    expect(sanitizeReturnTo(null)).toBeNull();
    expect(sanitizeReturnTo(undefined)).toBeNull();
    expect(sanitizeReturnTo("")).toBeNull();
  });

  it("accepts a normal in-app path", () => {
    expect(sanitizeReturnTo("/listing/42")).toBe("/listing/42");
  });

  it("preserves query strings", () => {
    expect(sanitizeReturnTo("/search?q=manila")).toBe("/search?q=manila");
  });

  it("normalizes the hash-router form /#/listing/42 to /listing/42", () => {
    expect(sanitizeReturnTo("/#/listing/42")).toBe("/listing/42");
  });

  it("normalizes a bare hash form #/listing/42 to /listing/42", () => {
    expect(sanitizeReturnTo("#/listing/42")).toBe("/listing/42");
  });

  it("rejects protocol-relative URLs", () => {
    expect(sanitizeReturnTo("//evil.com")).toBeNull();
    expect(sanitizeReturnTo("///evil.com")).toBeNull();
  });

  it("rejects absolute URLs with a scheme", () => {
    expect(sanitizeReturnTo("https://evil.com")).toBeNull();
    expect(sanitizeReturnTo("http://evil.com/x")).toBeNull();
    expect(sanitizeReturnTo("javascript:alert(1)")).toBeNull();
  });

  it("rejects backslash-based bypasses", () => {
    expect(sanitizeReturnTo("/\\evil.com")).toBeNull();
    expect(sanitizeReturnTo("\\/evil.com")).toBeNull();
  });

  it("rejects relative paths without a leading slash", () => {
    expect(sanitizeReturnTo("listing/42")).toBeNull();
    expect(sanitizeReturnTo("..%2f..%2fetc")).toBeNull();
  });

  it("rejects whitespace-padded schemes", () => {
    expect(sanitizeReturnTo(" https://evil.com")).toBeNull();
  });
});
