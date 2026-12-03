import { describe, expect, test } from "bun:test";
import { parseScheme, SCHEME_BOOT_SCRIPT, SCHEME_STORAGE_KEY } from "./colorScheme";
describe("viewer colour scheme", () => {
  test("only 'light' is an override", () => {
    expect(parseScheme("light")).toBe("light");
    expect(parseScheme("dark")).toBe("default");
    expect(parseScheme(null)).toBe("default");
  });
  test("boot script is valid JavaScript reading the same key", () => {
    expect(() => new Function(SCHEME_BOOT_SCRIPT)).not.toThrow();
    expect(SCHEME_BOOT_SCRIPT).toContain(SCHEME_STORAGE_KEY);
  });
});
