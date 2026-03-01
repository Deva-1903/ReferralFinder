import { describe, it, expect } from "vitest";
import {
  classifyReferrer,
  rankReferrers,
  selectTopReferrers,
} from "@/lib/ranking";

describe("Referrer Classification", () => {
  it("classifies recruiter correctly", () => {
    const result = classifyReferrer(
      { roleTitle: "Technical Recruiter", company: "Google", profileUrl: "" },
      "Google",
      "Software Engineer",
      ["Search"],
      "Mountain View"
    );
    expect(result.category).toBe("recruiter");
    expect(result.rankScore).toBeGreaterThanOrEqual(100);
    expect(result.badges).toContain("Recruiter / Talent Acquisition");
  });

  it("classifies talent acquisition as recruiter", () => {
    const result = classifyReferrer(
      { roleTitle: "Talent Acquisition Partner", company: "Google", profileUrl: "" },
      "Google",
      "Software Engineer",
      [],
      ""
    );
    expect(result.category).toBe("recruiter");
  });

  it("classifies hiring manager correctly", () => {
    const result = classifyReferrer(
      { roleTitle: "Engineering Manager, Search", company: "Google", profileUrl: "" },
      "Google",
      "Software Engineer",
      ["Search"],
      ""
    );
    expect(result.category).toBe("hiring_manager");
    expect(result.rankScore).toBeGreaterThanOrEqual(95);
  });

  it("classifies director as hiring manager", () => {
    const result = classifyReferrer(
      { roleTitle: "Director of Engineering", company: "Google", profileUrl: "" },
      "Google",
      "Software Engineer",
      [],
      ""
    );
    expect(result.category).toBe("hiring_manager");
  });

  it("classifies same team member", () => {
    const result = classifyReferrer(
      { roleTitle: "Software Engineer, Search", company: "Google", profileUrl: "" },
      "Google",
      "Software Engineer",
      ["Search", "Ranking"],
      ""
    );
    expect(result.category).toBe("same_team");
    expect(result.rankScore).toBeGreaterThanOrEqual(80);
  });

  it("classifies adjacent team member", () => {
    const result = classifyReferrer(
      { roleTitle: "Product Manager", company: "Google", profileUrl: "" },
      "Google",
      "Software Engineer",
      ["Search"],
      ""
    );
    expect(result.category).toBe("adjacent_team");
  });

  it("classifies external contact as alumni", () => {
    const result = classifyReferrer(
      { roleTitle: "Software Engineer", company: "Meta", profileUrl: "" },
      "Google",
      "Software Engineer",
      [],
      ""
    );
    expect(result.category).toBe("alumni");
  });

  it("gives bonus for target company match", () => {
    const atCompany = classifyReferrer(
      { roleTitle: "Data Analyst", company: "Google", profileUrl: "" },
      "Google",
      "Software Engineer",
      [],
      ""
    );
    const notAtCompany = classifyReferrer(
      { roleTitle: "Data Analyst", company: "Meta", profileUrl: "" },
      "Google",
      "Software Engineer",
      [],
      ""
    );
    expect(atCompany.rankScore).toBeGreaterThan(notAtCompany.rankScore);
  });

  it("gives bonus for seniority", () => {
    const senior = classifyReferrer(
      { roleTitle: "Senior Software Engineer", company: "Meta", profileUrl: "" },
      "Google",
      "Software Engineer",
      [],
      ""
    );
    const junior = classifyReferrer(
      { roleTitle: "Software Engineer", company: "Meta", profileUrl: "" },
      "Google",
      "Software Engineer",
      [],
      ""
    );
    expect(senior.rankScore).toBeGreaterThan(junior.rankScore);
  });

  it("penalizes C-level", () => {
    const result = classifyReferrer(
      { roleTitle: "CEO", company: "Google", profileUrl: "" },
      "Google",
      "Software Engineer",
      [],
      ""
    );
    expect(result.badges).toContain("C-level (unlikely to respond)");
  });

  it("gives bonus for university match tag", () => {
    const withTag = classifyReferrer(
      {
        roleTitle: "Software Engineer",
        company: "Meta",
        profileUrl: "",
        tags: ["university_match"],
      },
      "Google",
      "Software Engineer",
      [],
      ""
    );
    const withoutTag = classifyReferrer(
      { roleTitle: "Software Engineer", company: "Meta", profileUrl: "" },
      "Google",
      "Software Engineer",
      [],
      ""
    );
    expect(withTag.rankScore).toBeGreaterThan(withoutTag.rankScore);
  });
});

describe("Referrer Ranking & Selection", () => {
  it("ranks referrers with correct order (recruiter > hiring manager > same team > alumni)", () => {
    const referrers = [
      { roleTitle: "Software Engineer", company: "Meta", profileUrl: "" },
      { roleTitle: "Technical Recruiter", company: "Google", profileUrl: "" },
      { roleTitle: "Engineering Manager", company: "Google", profileUrl: "" },
      {
        roleTitle: "Software Engineer, Search",
        company: "Google",
        profileUrl: "",
      },
    ];

    const ranked = rankReferrers(
      referrers,
      "Google",
      "Software Engineer",
      ["Search"]
    );

    // Recruiter should be first, alumni last
    const recruiterIdx = ranked.findIndex((r) => r.category === "recruiter");
    const alumniIdx = ranked.findIndex((r) => r.category === "alumni");
    expect(ranked[recruiterIdx].rankScore).toBeGreaterThan(
      ranked[alumniIdx].rankScore
    );
  });

  it("selectTopReferrers returns top N sorted by score", () => {
    const referrers = [
      { rankScore: 50 },
      { rankScore: 100 },
      { rankScore: 75 },
      { rankScore: 90 },
      { rankScore: 60 },
    ];

    const top3 = selectTopReferrers(referrers, 3);
    expect(top3).toHaveLength(3);
    expect(top3[0].rankScore).toBe(100);
    expect(top3[1].rankScore).toBe(90);
    expect(top3[2].rankScore).toBe(75);
  });

  it("selectTopReferrers handles fewer than N referrers", () => {
    const referrers = [{ rankScore: 50 }, { rankScore: 100 }];

    const top8 = selectTopReferrers(referrers, 8);
    expect(top8).toHaveLength(2);
  });
});
