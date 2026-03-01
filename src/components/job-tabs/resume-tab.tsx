"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2, Sparkles, FileOutput, AlertCircle } from "lucide-react";
import { ResumePreview } from "@/components/resume-preview";
import type { Job } from "@/app/jobs/[id]/page";
import type { ResumeData } from "@/lib/latex-resume";

interface Props {
  job: Job;
}

interface GenerateResult {
  latexSource: string;
  resumeData: ResumeData;
  reasoning: string;
  selection: {
    experienceCount: number;
    projectCount: number;
    educationCount: number;
    skillCount: number;
  };
}

interface ExistingResume {
  latexSource: string;
  selectedExperience: string;
  selectedProjects: string;
  selectedEducation: string;
  selectedSkills: string;
  tailoredBullets: string;
  aiReasoning: string;
  headerName: string;
  headerContact: string;
  updatedAt: string;
}

export function ResumeTab({ job }: Props) {
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<GenerateResult | null>(null);
  const [existing, setExisting] = useState<ExistingResume | null>(null);
  const [loadingExisting, setLoadingExisting] = useState(true);

  useEffect(() => {
    fetchExisting();
  }, [job.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function fetchExisting() {
    try {
      const res = await fetch(`/api/resume/generate?jobId=${job.id}`);
      if (res.ok) {
        const data = await res.json();
        if (data) setExisting(data);
      }
    } finally {
      setLoadingExisting(false);
    }
  }

  async function generateResume() {
    setGenerating(true);
    try {
      const res = await fetch("/api/resume/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: job.id }),
      });
      if (res.ok) {
        const data: GenerateResult = await res.json();
        setResult(data);
        setExisting(null); // new result replaces existing
        toast.success(
          `Tailored resume generated! ${data.selection.experienceCount} experiences, ${data.selection.projectCount} projects selected.`
        );
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || "Failed to generate resume");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setGenerating(false);
    }
  }

  if (loadingExisting) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  const hasPool = true; // We'll check via the generate API

  return (
    <div className="space-y-6 mt-4">
      {/* Generate button */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileOutput className="h-5 w-5" />
            Tailored Resume
          </CardTitle>
          <CardDescription>
            AI selects the most relevant experience, projects, and skills from
            your pool to create a tailored 1-page resume for this job. Download
            as LaTeX (.tex) and compile in Overleaf.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            <Button
              onClick={generateResume}
              disabled={generating}
              size="lg"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Generating tailored resume...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  {result || existing
                    ? "Regenerate Resume"
                    : "Generate Tailored Resume"}
                </>
              )}
            </Button>

            {(result || existing) && (
              <Badge variant="default" className="text-sm">
                ✓ Resume ready
              </Badge>
            )}
          </div>

          <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/50 text-sm">
            <AlertCircle className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
            <div className="text-muted-foreground">
              <strong>How it works:</strong> AI analyzes the job description and
              selects the best 2-3 experiences + 1-2 projects from your
              experience pool. Bullet points are tailored (rephrased, never
              fabricated) to match JD keywords. The result is a clean LaTeX
              resume using Jake&apos;s Resume template.
              {!hasPool && (
                <span className="text-destructive block mt-1">
                  ⚠️ No experience items found. Upload a resume on your{" "}
                  <a href="/profile" className="underline">
                    Profile page
                  </a>{" "}
                  first.
                </span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Show generated result */}
      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Resume Preview
              <Badge variant="outline" className="ml-2">
                {result.selection.experienceCount} exp ·{" "}
                {result.selection.projectCount} proj ·{" "}
                {result.selection.skillCount} skills
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResumePreview
              latexSource={result.latexSource}
              resumeData={result.resumeData}
              reasoning={result.reasoning}
            />
          </CardContent>
        </Card>
      )}

      {/* Show existing saved resume */}
      {!result && existing && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Previously Generated Resume
              <Badge variant="outline" className="ml-2 text-xs">
                {new Date(existing.updatedAt).toLocaleString()}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ExistingResumeView existing={existing} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

/**
 * Shows a previously generated resume (LaTeX source + preview actions)
 */
function ExistingResumeView({
  existing,
}: {
  existing: ExistingResume;
}) {
  function downloadTex() {
    const blob = new Blob([existing.latexSource], { type: "text/x-tex" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "resume.tex";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("resume.tex downloaded!");
  }

  function copyLatex() {
    navigator.clipboard.writeText(existing.latexSource);
    toast.success("LaTeX source copied!");
  }

  function openInOverleaf() {
    const encoded = encodeURIComponent(existing.latexSource);
    window.open(
      `https://www.overleaf.com/docs?snip_uri=data:text/x-tex,${encoded}`,
      "_blank"
    );
  }

  return (
    <div className="space-y-4">
      {existing.aiReasoning && (
        <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800 text-sm">
          <span className="font-medium text-blue-700 dark:text-blue-300">
            AI Reasoning:
          </span>{" "}
          <span className="text-blue-600 dark:text-blue-400">
            {existing.aiReasoning}
          </span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button onClick={downloadTex} size="sm">
          Download .tex
        </Button>
        <Button onClick={copyLatex} variant="outline" size="sm">
          Copy LaTeX
        </Button>
        <Button onClick={openInOverleaf} variant="outline" size="sm">
          Open in Overleaf
        </Button>
      </div>

      <div className="relative">
        <pre className="p-4 overflow-auto max-h-[600px] text-xs font-mono bg-zinc-950 text-zinc-300 rounded-lg leading-relaxed">
          {existing.latexSource}
        </pre>
      </div>
    </div>
  );
}
