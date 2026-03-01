import { describe, it, expect } from "vitest";
import { generateSearchActions } from "@/lib/search-actions";

describe("Search Action URL Generation", () => {
  it("generates between 6 and 10 search actions", () => {
    const actions = generateSearchActions(
      "Google",
      "Software Engineer",
      ["Search", "Ranking"],
      "Mountain View"
    );
    expect(actions.length).toBeGreaterThanOrEqual(6);
    expect(actions.length).toBeLessThanOrEqual(10);
  });

  it("includes LinkedIn search links", () => {
    const actions = generateSearchActions(
      "Google",
      "Software Engineer",
      [],
      ""
    );
    const linkedinActions = actions.filter((a) => a.type === "linkedin");
    expect(linkedinActions.length).toBeGreaterThanOrEqual(2);
  });

  it("includes Google search links", () => {
    const actions = generateSearchActions(
      "Google",
      "Software Engineer",
      [],
      ""
    );
    const googleActions = actions.filter((a) => a.type === "google");
    expect(googleActions.length).toBeGreaterThanOrEqual(2);
  });

  it("properly encodes URLs", () => {
    const actions = generateSearchActions(
      "Jane & Co.",
      "Data Scientist",
      ["Machine Learning"],
      "San Francisco"
    );
    for (const action of actions) {
      // Should not contain raw spaces or special chars in URL
      expect(action.url).not.toContain(" ");
      expect(action.url).toMatch(/^https?:\/\//);
    }
  });

  it("encodes company name with special characters", () => {
    const actions = generateSearchActions(
      "McKinsey & Company",
      "Consultant",
      [],
      ""
    );
    expect(actions[0].url).toContain("McKinsey");
    expect(actions[0].url).not.toContain("McKinsey & Company"); // should be encoded
  });

  it("includes recruiter search link", () => {
    const actions = generateSearchActions(
      "Stripe",
      "Backend Engineer",
      [],
      ""
    );
    expect(actions.some((a) => a.label.includes("Recruiter"))).toBe(true);
  });

  it("includes hiring manager search link", () => {
    const actions = generateSearchActions(
      "Stripe",
      "Backend Engineer",
      [],
      ""
    );
    expect(actions.some((a) => a.label.includes("Hiring Manager"))).toBe(true);
  });

  it("includes team keyword search when provided", () => {
    const actions = generateSearchActions(
      "Google",
      "Software Engineer",
      ["Search", "Ranking"],
      ""
    );
    expect(
      actions.some((a) => a.label.includes("Team members"))
    ).toBe(true);
  });

  it("Google search links use site:linkedin.com/in", () => {
    const actions = generateSearchActions(
      "Google",
      "Software Engineer",
      [],
      ""
    );
    const googleActions = actions.filter((a) => a.type === "google");
    expect(
      googleActions.some((a) => a.url.includes("site%3Alinkedin.com%2Fin"))
    ).toBe(true);
  });

  it("includes location-based search when location provided", () => {
    const withLocation = generateSearchActions(
      "Google",
      "Software Engineer",
      [],
      "San Francisco"
    );
    const withoutLocation = generateSearchActions(
      "Google",
      "Software Engineer",
      [],
      ""
    );
    expect(withLocation.length).toBeGreaterThan(withoutLocation.length);
  });
});
