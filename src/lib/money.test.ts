import { describe, expect, it } from "vitest";
import { formatFcfa } from "./money";

describe("formatFcfa", () => {
  it("formate sans décimales avec séparateur de milliers", () => {
    expect(formatFcfa(12000)).toBe("12\u202f000 FCFA");
    expect(formatFcfa(6500)).toBe("6\u202f500 FCFA");
    expect(formatFcfa(0)).toBe("0 FCFA");
  });

  it("refuse les décimales", () => {
    expect(() => formatFcfa(10.5)).toThrow(RangeError);
  });
});
