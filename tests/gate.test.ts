import { describe, it, expect } from "vitest";
import { isAuthorized, safeEqual } from "@/lib/security/gate";

const basic = (u: string, p: string) => `Basic ${Buffer.from(`${u}:${p}`).toString("base64")}`;

describe("operator gate (Basic Auth)", () => {
  it("accepts the correct user + password", () => {
    expect(isAuthorized(basic("nova", "s3cret"), "nova", "s3cret")).toBe(true);
  });
  it("rejects a wrong password", () => {
    expect(isAuthorized(basic("nova", "wrong"), "nova", "s3cret")).toBe(false);
  });
  it("rejects a wrong user", () => {
    expect(isAuthorized(basic("someone", "s3cret"), "nova", "s3cret")).toBe(false);
  });
  it("rejects a missing or non-Basic header", () => {
    expect(isAuthorized(null, "nova", "s3cret")).toBe(false);
    expect(isAuthorized("Bearer x", "nova", "s3cret")).toBe(false);
    expect(isAuthorized("Basic", "nova", "s3cret")).toBe(false);
  });
  it("rejects malformed base64 / missing colon", () => {
    expect(isAuthorized("Basic @@@notbase64@@@", "nova", "s3cret")).toBe(false);
    expect(isAuthorized(`Basic ${Buffer.from("nocolon").toString("base64")}`, "nova", "s3cret")).toBe(false);
  });
  it("treats an empty configured password as never-authorized (fail closed)", () => {
    expect(isAuthorized(basic("nova", ""), "nova", "")).toBe(false);
  });
  it("preserves passwords containing a colon", () => {
    expect(isAuthorized(basic("nova", "a:b:c"), "nova", "a:b:c")).toBe(true);
  });
  it("safeEqual is length-aware and correct", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
});
