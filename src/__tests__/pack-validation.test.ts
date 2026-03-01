import { describe, it, expect } from "vitest";
import { validateTailoredBullets } from "@/lib/ai/generate-pack";

describe("Resume Pack Validation (No Fabricated Claims)", () => {
  const originalBullets = [
    { section: "Experience", text: "Built REST APIs using Node.js serving 10K users" },
    { section: "Experience", text: "Improved query performance by 30% through index optimization" },
    { section: "Projects", text: "Developed a React dashboard for monitoring metrics" },
  ];

  it("accepts valid tailored bullets with proper source references", () => {
    const tailored = [
      {
        original: "Built REST APIs using Node.js serving 10K users",
        tailored: "Engineered scalable REST APIs using Node.js, serving 10K+ concurrent users",
        source: "existing bullet [0] (Experience)",
        reason: "Added 'scalable' and 'concurrent' to match JD keywords",
      },
    ];

    const warnings = validateTailoredBullets(originalBullets, tailored);
    expect(warnings).toHaveLength(0);
  });

  it("warns when source reference is missing", () => {
    const tailored = [
      {
        original: "Built REST APIs using Node.js serving 10K users",
        tailored: "Engineered microservices architecture using Kubernetes and Docker",
        source: "", // no source!
        reason: "New bullet",
      },
    ];

    const warnings = validateTailoredBullets(originalBullets, tailored);
    expect(warnings.length).toBeGreaterThan(0);
    expect(warnings[0]).toContain("no valid source reference");
  });

  it("warns when source index is out of range", () => {
    const tailored = [
      {
        original: "Some bullet",
        tailored: "Rewrote version of bullet that doesn't exist",
        source: "existing bullet [99]",
        reason: "Reference to nonexistent bullet",
      },
    ];

    const warnings = validateTailoredBullets(originalBullets, tailored);
    expect(warnings.length).toBeGreaterThan(0);
    expect(warnings[0]).toContain("index [99]");
  });

  it("warns when tailored bullet is dramatically longer (potential fabrication)", () => {
    const shortOriginal = "Built APIs.";
    const tailored = [
      {
        original: shortOriginal,
        tailored: "Architected and implemented a comprehensive suite of high-performance RESTful APIs using Node.js, Express, and TypeScript, integrated with PostgreSQL and Redis, serving over 100K daily active users across 15 microservices with 99.9% uptime, achieving sub-50ms P99 latency while processing 500 requests per second during peak loads, which resulted in a 45% reduction in infrastructure costs and a 300% improvement in developer productivity.",
        source: "existing bullet [0] (Experience)",
        reason: "Expanded with details",
      },
    ];

    const warnings = validateTailoredBullets(
      [{ section: "Experience", text: shortOriginal }],
      tailored
    );
    expect(warnings.length).toBeGreaterThan(0);
    expect(warnings[0]).toContain("fabrication");
  });

  it("accepts normal-length rewrites", () => {
    const tailored = [
      {
        original: "Built REST APIs using Node.js serving 10K users",
        tailored: "Developed and maintained RESTful APIs using Node.js, serving 10,000+ users",
        source: "existing bullet [0] (Experience)",
        reason: "Professional language",
      },
      {
        original: "Improved query performance by 30% through index optimization",
        tailored: "Optimized database query performance by 30% via strategic index tuning",
        source: "existing bullet [1] (Experience)",
        reason: "Active voice",
      },
    ];

    const warnings = validateTailoredBullets(originalBullets, tailored);
    expect(warnings).toHaveLength(0);
  });
});
