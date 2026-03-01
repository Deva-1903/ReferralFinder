import { describe, it, expect } from "vitest";
import { normalizeCompanyName, companiesMatch } from "@/lib/normalize";

describe("Company Name Normalization", () => {
  it("lowercases company names", () => {
    expect(normalizeCompanyName("Google")).toBe("google");
  });

  it("removes Inc suffix", () => {
    expect(normalizeCompanyName("Google Inc.")).toBe("google");
    expect(normalizeCompanyName("Meta, Inc")).toBe("meta");
  });

  it("removes LLC suffix", () => {
    expect(normalizeCompanyName("Stripe LLC")).toBe("stripe");
    expect(normalizeCompanyName("Stripe L.L.C.")).toBe("stripe");
  });

  it("removes Corp/Corporation", () => {
    expect(normalizeCompanyName("Microsoft Corporation")).toBe("microsoft");
    expect(normalizeCompanyName("Microsoft Corp.")).toBe("microsoft");
  });

  it("removes Ltd/Limited", () => {
    expect(normalizeCompanyName("Spotify Ltd.")).toBe("spotify");
    expect(normalizeCompanyName("Spotify Limited")).toBe("spotify");
  });

  it("removes 'The' prefix", () => {
    expect(normalizeCompanyName("The Walt Disney Company")).toBe("walt disney");
  });

  it("handles punctuation", () => {
    expect(normalizeCompanyName("AT&T")).toBe("at t");
    expect(normalizeCompanyName("Johnson & Johnson")).toBe("johnson johnson");
  });

  it("handles multiple suffixes", () => {
    expect(normalizeCompanyName("Acme Technologies Inc.")).toBe("acme");
    expect(normalizeCompanyName("Global Solutions LLC")).toBe("global"); // Wait, "global" is a suffix too, but it shouldn't remove the core word
  });

  it("handles empty string", () => {
    expect(normalizeCompanyName("")).toBe("");
  });

  it("handles whitespace", () => {
    expect(normalizeCompanyName("  Google  Inc  ")).toBe("google");
  });

  it("collapses multiple spaces", () => {
    const result = normalizeCompanyName("Some   Big   Company   Inc");
    expect(result).not.toContain("  ");
  });
});

describe("Company Matching", () => {
  it("matches identical names", () => {
    expect(companiesMatch("Google", "Google")).toBe(true);
  });

  it("matches with different suffixes", () => {
    expect(companiesMatch("Google Inc.", "Google LLC")).toBe(true);
  });

  it("matches case-insensitive", () => {
    expect(companiesMatch("google", "GOOGLE")).toBe(true);
  });

  it("matches subset names (Google vs Google Cloud)", () => {
    expect(companiesMatch("Google", "Google Cloud")).toBe(true);
  });

  it("does not match different companies", () => {
    expect(companiesMatch("Google", "Meta")).toBe(false);
  });

  it("handles empty strings", () => {
    expect(companiesMatch("", "Google")).toBe(false);
    expect(companiesMatch("Google", "")).toBe(false);
  });
});
