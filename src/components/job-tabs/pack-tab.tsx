"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Loader2, Sparkles, Copy, CheckCircle2, AlertTriangle, FileText } from "lucide-react";
import type { Job } from "@/app/jobs/[id]/page";

interface Props {
  job: Job;
  onUpdate: () => void;
}

interface PackResult {
  resumePack: {
    keywords: string[];
    missingKeywords: string[];
    niceToHaveKeywords: string[];
    riskFlags: string[];
    matchScore: number;
    tailoredBullets: {
      original: string;
      tailored: string;
      source: string;
      reason: string;
    }[];
  };
  answers: {
    workAuth: string;
    whyCompany: string;
    whyRole: string;
    projectStoryShort: string;
    projectStoryMedium: string;
    projectStoryLong: string;
  };
  warnings: string[];
}

export function PackTab({ job, onUpdate }: Props) {
  const [generating, setGenerating] = useState(false);
  const [pack, setPack] = useState<PackResult | null>(null);

  async function generatePack() {
    setGenerating(true);
    try {
      const res = await fetch("/api/ai/generate-pack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: job.id }),
      });
      if (res.ok) {
        const data = await res.json();
        setPack(data);
        onUpdate();
        toast.success("Application pack generated!");
      } else {
        toast.error("Failed to generate pack — check your OpenAI key");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setGenerating(false);
    }
  }

  function copyToClipboard(text: string, label: string) {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied!`);
  }

  const atsKeywords = safeParseArray(job.jobPack?.atsKeywords);
  const atsMissing = safeParseArray(job.jobPack?.atsMissing);
  const atsRiskFlags = safeParseArray(job.jobPack?.atsRiskFlags);

  return (
    <div className="space-y-6 mt-4">
      {/* Generate button */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5" />
            Application Pack
          </CardTitle>
          <CardDescription>
            Generate resume tailoring suggestions, ATS analysis, and answer
            drafts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={generatePack} disabled={generating}>
            {generating ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 mr-2" />
            )}
            {pack || job.jobPack?.generatedAt
              ? "Regenerate Pack"
              : "Generate Pack"}
          </Button>

          {job.jobPack && (
            <div className="flex gap-2 mt-3">
              {job.jobPack.resumeReady && (
                <Badge variant="default">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Resume
                </Badge>
              )}
              {job.jobPack.answersReady && (
                <Badge variant="default">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Answers
                </Badge>
              )}
              {job.jobPack.outreachReady && (
                <Badge variant="default">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Outreach
                </Badge>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ATS Analysis (from stored pack or just-generated) */}
      {(atsKeywords.length > 0 || pack) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              ATS Keyword Checklist
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium">Match Score:</span>
              <Progress
                value={pack?.resumePack.matchScore || job.jobPack?.atsMatchScore || 0}
                className="flex-1"
              />
              <span className="text-lg font-bold">
                {pack?.resumePack.matchScore || job.jobPack?.atsMatchScore || 0}%
              </span>
            </div>

            <div>
              <span className="text-sm font-medium">Top Keywords:</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {(pack?.resumePack.keywords || atsKeywords).map((k) => (
                  <Badge key={k} variant="secondary">{k}</Badge>
                ))}
              </div>
            </div>

            <div>
              <span className="text-sm font-medium text-destructive">
                Missing Must-Haves:
              </span>
              <div className="flex flex-wrap gap-1 mt-1">
                {(pack?.resumePack.missingKeywords || atsMissing).map((k) => (
                  <Badge key={k} variant="destructive">{k}</Badge>
                ))}
              </div>
            </div>

            {atsRiskFlags.length > 0 && (
              <div>
                <span className="text-sm font-medium text-yellow-600">
                  Risk Flags:
                </span>
                <ul className="mt-1 space-y-1">
                  {(pack?.resumePack.riskFlags || atsRiskFlags).map((f, i) => (
                    <li key={i} className="text-sm flex items-center gap-2">
                      <AlertTriangle className="h-3 w-3 text-yellow-600" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Tailored Bullets */}
      {pack && pack.resumePack.tailoredBullets.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Resume Bullet Suggestions</CardTitle>
            <CardDescription>
              Only rephrases — no fabricated experience.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {pack.warnings.length > 0 && (
              <div className="p-3 bg-yellow-50 dark:bg-yellow-950/20 rounded border border-yellow-200">
                <p className="text-sm font-medium text-yellow-800 mb-1">
                  ⚠️ Validation Warnings:
                </p>
                {pack.warnings.map((w, i) => (
                  <p key={i} className="text-sm text-yellow-700">
                    {w}
                  </p>
                ))}
              </div>
            )}

            {pack.resumePack.tailoredBullets.map((bullet, i) => (
              <div key={i} className="border rounded p-3 space-y-2">
                <div className="text-xs text-muted-foreground">
                  {bullet.source}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">
                      Original:
                    </span>
                    <p className="text-sm">{bullet.original}</p>
                  </div>
                  <div>
                    <span className="text-xs font-medium text-green-600">
                      Tailored:
                    </span>
                    <p className="text-sm">{bullet.tailored}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    {bullet.reason}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copyToClipboard(bullet.tailored, "Bullet")}
                  >
                    <Copy className="h-3 w-3 mr-1" />
                    Copy
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Answer Drafts */}
      {pack && (
        <Card>
          <CardHeader>
            <CardTitle>Application Answer Bank</CardTitle>
            <CardDescription>
              Pre-drafted answers for common application questions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { label: "Work Authorization", content: pack.answers.workAuth },
              { label: "Why This Company?", content: pack.answers.whyCompany },
              { label: "Why This Role?", content: pack.answers.whyRole },
              {
                label: "Project Story (Short)",
                content: pack.answers.projectStoryShort,
              },
              {
                label: "Project Story (Medium)",
                content: pack.answers.projectStoryMedium,
              },
              {
                label: "Project Story (Long)",
                content: pack.answers.projectStoryLong,
              },
            ].map((answer, i) => (
              <div key={i}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">{answer.label}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      copyToClipboard(answer.content, answer.label)
                    }
                  >
                    <Copy className="h-3 w-3 mr-1" />
                    Copy
                  </Button>
                </div>
                <p className="text-sm bg-muted/50 p-3 rounded">
                  {answer.content}
                </p>
                {i < 5 && <Separator className="mt-3" />}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function safeParseArray(str?: string): string[] {
  try {
    return JSON.parse(str || "[]");
  } catch {
    return [];
  }
}
