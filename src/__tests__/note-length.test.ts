import { describe, it, expect } from "vitest";
import { detectCringe } from "@/lib/ai/generate-outreach";

describe("Note Length Guardrails", () => {
  it("flags connection request over 300 chars", () => {
    const longNote = "A".repeat(350);
    const flags = detectCringe(longNote, 300);
    expect(flags.some((f) => f.type === "too_long")).toBe(true);
    expect(flags[0].message).toContain("350");
    expect(flags[0].message).toContain("300");
  });

  it("does not flag connection request under 300 chars", () => {
    const shortNote = "Hi! I'm interested in the SWE role at your company.";
    const flags = detectCringe(shortNote, 300);
    expect(flags.some((f) => f.type === "too_long")).toBe(false);
  });

  it("flags after-accept over 500 chars", () => {
    const longNote = "B".repeat(550);
    const flags = detectCringe(longNote, 500);
    expect(flags.some((f) => f.type === "too_long")).toBe(true);
  });

  it("does not flag after-accept under 500 chars", () => {
    const note = "Thanks for connecting! I noticed the SWE role.";
    const flags = detectCringe(note, 500);
    expect(flags.some((f) => f.type === "too_long")).toBe(false);
  });

  it("exactly 300 chars is not too long", () => {
    const exact = "C".repeat(300);
    const flags = detectCringe(exact, 300);
    expect(flags.some((f) => f.type === "too_long")).toBe(false);
  });

  it("301 chars is too long for 300 limit", () => {
    const oneOver = "D".repeat(301);
    const flags = detectCringe(oneOver, 300);
    expect(flags.some((f) => f.type === "too_long")).toBe(true);
  });
});

describe("Cringe Detector", () => {
  it("flags generic phrases", () => {
    const flags = detectCringe(
      "I came across your profile and I hope this message finds you well.",
      500
    );
    expect(flags.some((f) => f.type === "too_generic")).toBe(true);
  });

  it("flags desperate tone", () => {
    const flags = detectCringe(
      "Please help me get this job. I desperately need this opportunity.",
      500
    );
    expect(flags.some((f) => f.type === "too_desperate")).toBe(true);
  });

  it("flags salesy language", () => {
    const flags = detectCringe(
      "You won't regret connecting with me. This is an incredible opportunity.",
      500
    );
    expect(flags.some((f) => f.type === "too_salesy")).toBe(true);
  });

  it("flags filler phrases", () => {
    const flags = detectCringe(
      "As you know, in today's competitive market, needless to say, I'm interested.",
      500
    );
    expect(flags.some((f) => f.type === "filler")).toBe(true);
  });

  it("does not flag clean message", () => {
    const flags = detectCringe(
      "Hi Alice, I noticed your work on the Search team. I applied for the SWE role and would appreciate a referral. My background in distributed systems aligns well.",
      500
    );
    expect(flags.length).toBe(0);
  });

  it("provides suggestions for each flag", () => {
    const flags = detectCringe(
      "I came across your profile and I desperately need your help.",
      500
    );
    for (const flag of flags) {
      expect(flag.suggestion).toBeTruthy();
      expect(flag.suggestion.length).toBeGreaterThan(5);
    }
  });
});
