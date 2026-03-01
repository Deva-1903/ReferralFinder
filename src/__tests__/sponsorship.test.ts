import { describe, it, expect } from "vitest";
import {
  detectJDSignals,
  computeSponsorshipScore,
} from "@/lib/sponsorship";

describe("Sponsorship JD Signal Detection", () => {
  it("detects negative signals - no sponsorship", () => {
    const signals = detectJDSignals(
      "This role does not offer visa sponsorship. Must be authorized to work in the US."
    );
    const negatives = signals.filter((s) => s.type === "negative");
    expect(negatives.length).toBeGreaterThanOrEqual(1);
    expect(negatives.some((s) => s.label.includes("sponsor"))).toBe(true);
  });

  it("detects negative signals - must be authorized", () => {
    const signals = detectJDSignals(
      "Candidates must be legally authorized to work in the United States."
    );
    const negatives = signals.filter((s) => s.type === "negative");
    expect(negatives.length).toBeGreaterThanOrEqual(1);
  });

  it("detects negative signals - US citizenship required", () => {
    const signals = detectJDSignals(
      "This position requires US citizenship due to government contracts."
    );
    const negatives = signals.filter((s) => s.type === "negative");
    expect(negatives.length).toBeGreaterThanOrEqual(1);
    expect(negatives.some((s) => s.label.includes("citizenship"))).toBe(true);
  });

  it("detects negative signals - security clearance", () => {
    const signals = detectJDSignals(
      "Must be able to obtain a security clearance."
    );
    const negatives = signals.filter((s) => s.type === "negative");
    expect(negatives.length).toBeGreaterThanOrEqual(1);
  });

  it("detects positive signals - sponsorship available", () => {
    const signals = detectJDSignals(
      "Visa sponsorship is available for qualified candidates."
    );
    const positives = signals.filter((s) => s.type === "positive");
    expect(positives.length).toBeGreaterThanOrEqual(1);
  });

  it("detects positive signals - open to OPT", () => {
    const signals = detectJDSignals(
      "We are open to OPT/CPT candidates."
    );
    const positives = signals.filter((s) => s.type === "positive");
    expect(positives.length).toBeGreaterThanOrEqual(1);
  });

  it("detects positive signals - will sponsor", () => {
    const signals = detectJDSignals(
      "We will sponsor H-1B visas for the right candidate."
    );
    const positives = signals.filter((s) => s.type === "positive");
    expect(positives.length).toBeGreaterThanOrEqual(1);
  });

  it("returns empty array for neutral text", () => {
    const signals = detectJDSignals(
      "We are looking for a software engineer with 3+ years of experience in React."
    );
    expect(signals.length).toBe(0);
  });

  it("detects both positive and negative signals in mixed text", () => {
    const signals = detectJDSignals(
      "Must be authorized to work in the US. However, visa sponsorship is available."
    );
    expect(signals.some((s) => s.type === "negative")).toBe(true);
    expect(signals.some((s) => s.type === "positive")).toBe(true);
  });
});

describe("Sponsorship Score Computation", () => {
  it("returns neutral score for no signals", () => {
    const result = computeSponsorshipScore("A normal job posting about React development.");
    expect(result.likelihood).toBe(50);
    expect(result.label).toBe("Uncertain");
    expect(result.confidence).toBe("LOW");
  });

  it("returns high score for positive signals + company history", () => {
    const result = computeSponsorshipScore(
      "Visa sponsorship is available. We will sponsor H-1B.",
      { totalPetitions: 500, recentYearCount: 100, yearRange: "2020-2024" },
      null
    );
    expect(result.likelihood).toBeGreaterThan(65);
    expect(result.label).toBe("Likely");
    expect(result.confidence).toBe("HIGH");
  });

  it("returns low score for negative signals", () => {
    const result = computeSponsorshipScore(
      "No visa sponsorship. Must be authorized to work. Cannot sponsor."
    );
    expect(result.likelihood).toBeLessThan(35);
    expect(result.label).toBe("Likely No");
  });

  it("factors in company history", () => {
    const withHistory = computeSponsorshipScore(
      "Looking for engineers.",
      { totalPetitions: 200, recentYearCount: 50, yearRange: "2020-2024" }
    );
    const without = computeSponsorshipScore("Looking for engineers.");
    expect(withHistory.likelihood).toBeGreaterThan(without.likelihood);
  });

  it("factors in user votes", () => {
    const result = computeSponsorshipScore(
      "Looking for engineers.",
      null,
      { confirmedSponsor: 10, confirmedNoSponsor: 2 }
    );
    expect(result.likelihood).toBeGreaterThan(50);
    expect(result.evidence.some((e) => e.type === "user_vote")).toBe(true);
  });

  it("score is clamped between 0 and 100", () => {
    const veryNegative = computeSponsorshipScore(
      "No sponsorship. Cannot sponsor. Will not sponsor. Must be authorized. US citizenship required. Security clearance needed.",
      { totalPetitions: 0, recentYearCount: 0, yearRange: "" }
    );
    expect(veryNegative.likelihood).toBeGreaterThanOrEqual(0);
    expect(veryNegative.likelihood).toBeLessThanOrEqual(100);

    const veryPositive = computeSponsorshipScore(
      "Visa sponsorship available. Open to OPT. Will sponsor H-1B.",
      { totalPetitions: 1000, recentYearCount: 500, yearRange: "2020-2024" },
      { confirmedSponsor: 100, confirmedNoSponsor: 0 }
    );
    expect(veryPositive.likelihood).toBeGreaterThanOrEqual(0);
    expect(veryPositive.likelihood).toBeLessThanOrEqual(100);
  });
});
