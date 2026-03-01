import { describe, it, expect } from "vitest";
import { computeJobScore } from "@/lib/job-scoring";

describe("Job Scoring / Triage", () => {
  it("gives high score for good fit + sponsorship + referrals", () => {
    const result = computeJobScore({
      jdKeywords: ["react", "typescript", "node.js", "aws"],
      jdMustHaves: ["react", "typescript"],
      jdSeniority: "mid",
      jdLocation: "San Francisco",
      userSkills: ["react", "typescript", "node.js", "aws", "python"],
      userSeniority: "mid",
      userPreferredLocations: ["San Francisco", "Remote"],
      userSeekingType: "full_time",
      sponsorshipLikelihood: 80,
      sponsorshipConfidence: "HIGH",
      userNeedsSponsorship: true,
      matchedContactsCount: 5,
      hasRecruiterContact: true,
      hasHiringManagerContact: false,
    });

    expect(result.overallScore).toBeGreaterThan(60);
    expect(result.fitScore).toBeGreaterThan(70);
    expect(result.reasons.length).toBeGreaterThan(0);
  });

  it("gives low score for poor fit", () => {
    const result = computeJobScore({
      jdKeywords: ["java", "spring", "microservices", "kubernetes"],
      jdMustHaves: ["java", "spring"],
      jdSeniority: "senior",
      jdLocation: "London",
      userSkills: ["python", "flask"],
      userSeniority: "junior",
      userPreferredLocations: ["New York"],
      userSeekingType: "internship",
      sponsorshipLikelihood: 20,
      sponsorshipConfidence: "MED",
      userNeedsSponsorship: true,
      matchedContactsCount: 0,
      hasRecruiterContact: false,
      hasHiringManagerContact: false,
    });

    expect(result.overallScore).toBeLessThan(40);
    expect(result.fitScore).toBeLessThan(30);
  });

  it("sponsorship doesn't affect score if user doesn't need it", () => {
    const result = computeJobScore({
      jdKeywords: ["react"],
      jdMustHaves: ["react"],
      jdSeniority: "mid",
      jdLocation: "Remote",
      userSkills: ["react"],
      userSeniority: "mid",
      userPreferredLocations: ["Remote"],
      userSeekingType: "full_time",
      sponsorshipLikelihood: 10, // very low
      sponsorshipConfidence: "HIGH",
      userNeedsSponsorship: false, // doesn't need it
      matchedContactsCount: 0,
      hasRecruiterContact: false,
      hasHiringManagerContact: false,
    });

    expect(result.sponsorshipScore).toBe(100); // should be 100 since not needed
  });

  it("ROI ordering works correctly", () => {
    const goodJob = computeJobScore({
      jdKeywords: ["react", "typescript"],
      jdMustHaves: ["react"],
      jdSeniority: "junior",
      jdLocation: "Remote",
      userSkills: ["react", "typescript", "next.js"],
      userSeniority: "junior",
      userPreferredLocations: ["Remote"],
      userSeekingType: "full_time",
      sponsorshipLikelihood: 70,
      sponsorshipConfidence: "MED",
      userNeedsSponsorship: true,
      matchedContactsCount: 3,
      hasRecruiterContact: true,
      hasHiringManagerContact: false,
    });

    const badJob = computeJobScore({
      jdKeywords: ["cobol", "mainframe"],
      jdMustHaves: ["cobol"],
      jdSeniority: "senior",
      jdLocation: "Antarctica",
      userSkills: ["react", "typescript"],
      userSeniority: "junior",
      userPreferredLocations: ["Remote"],
      userSeekingType: "internship",
      sponsorshipLikelihood: 10,
      sponsorshipConfidence: "LOW",
      userNeedsSponsorship: true,
      matchedContactsCount: 0,
      hasRecruiterContact: false,
      hasHiringManagerContact: false,
    });

    expect(goodJob.overallScore).toBeGreaterThan(badJob.overallScore);
  });

  it("formula weights are correct: 0.45 fit + 0.35 sponsor + 0.20 referral", () => {
    // Test with known values
    const result = computeJobScore({
      jdKeywords: [],
      jdMustHaves: [],
      jdSeniority: "mid",
      jdLocation: "",
      userSkills: [],
      userSeniority: "mid",
      userPreferredLocations: [],
      userSeekingType: "full_time",
      sponsorshipLikelihood: 50,
      sponsorshipConfidence: "HIGH",
      userNeedsSponsorship: false,
      matchedContactsCount: 0,
      hasRecruiterContact: false,
      hasHiringManagerContact: false,
    });

    // When user doesn't need sponsorship, sponsorshipScore = 100
    // referralScore should be 0 (no contacts)
    // overallScore = fitScore * 0.45 + 100 * 0.35 + 0 * 0.20
    const expected = Math.round(result.fitScore * 0.45 + 100 * 0.35 + 0);
    expect(result.overallScore).toBe(Math.min(100, expected));
  });
});
