"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Shield, TrendingUp, Users, Target, AlertTriangle, CheckCircle2, HelpCircle } from "lucide-react";
import type { Job } from "@/app/jobs/[id]/page";
import { toast } from "sonner";

interface Props {
  job: Job;
  onUpdate: () => void;
}

const APP_STATUSES = [
  { value: "not_started", label: "Not Started" },
  { value: "resume_ready", label: "Resume Ready" },
  { value: "applied", label: "Applied" },
  { value: "oa", label: "Online Assessment" },
  { value: "interview", label: "Interview" },
  { value: "offer", label: "Offer" },
  { value: "rejected", label: "Rejected" },
];

export function OverviewTab({ job, onUpdate }: Props) {
  const sponsorshipReasons = safeParseArray(job.sponsorshipReasons);
  const scoreReasons = safeParseArray(job.scoreReasons);
  const keywords = safeParseArray(job.keywords);
  const mustHaves = safeParseArray(job.mustHaves);

  function getSponsorshipIcon() {
    if (job.sponsorshipLikelihood >= 65)
      return <CheckCircle2 className="h-5 w-5 text-green-600" />;
    if (job.sponsorshipLikelihood <= 35)
      return <AlertTriangle className="h-5 w-5 text-red-600" />;
    return <HelpCircle className="h-5 w-5 text-yellow-600" />;
  }

  function getSponsorshipLabel() {
    if (job.sponsorshipLikelihood < 0) return "Not Analyzed";
    if (job.sponsorshipLikelihood >= 65) return "Likely";
    if (job.sponsorshipLikelihood <= 35) return "Likely No";
    return "Uncertain";
  }

  function getSponsorshipColor() {
    if (job.sponsorshipLikelihood >= 65)
      return "border-green-200 bg-green-50 dark:bg-green-950/20";
    if (job.sponsorshipLikelihood <= 35)
      return "border-red-200 bg-red-50 dark:bg-red-950/20";
    return "border-yellow-200 bg-yellow-50 dark:bg-yellow-950/20";
  }

  async function updateAppStatus(status: string) {
    try {
      // We need the application to exist
      const res = await fetch(`/api/jobs/${job.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        onUpdate();
        toast.success(`Status updated to ${status}`);
      }
    } catch {
      toast.error("Failed to update status");
    }
  }

  return (
    <div className="space-y-6 mt-4">
      {/* Score Cards */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6 text-center">
            <TrendingUp className="h-6 w-6 mx-auto mb-2 text-primary" />
            <div className="text-3xl font-bold">{job.overallScore}</div>
            <div className="text-sm text-muted-foreground">ROI Score</div>
            <Progress value={job.overallScore} className="mt-2" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <Target className="h-6 w-6 mx-auto mb-2 text-blue-600" />
            <div className="text-3xl font-bold">{job.fitScore}</div>
            <div className="text-sm text-muted-foreground">Fit Score</div>
            <Progress value={job.fitScore} className="mt-2" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <Shield className="h-6 w-6 mx-auto mb-2" />
            <div className="text-3xl font-bold">
              {job.sponsorshipLikelihood >= 0 ? job.sponsorshipLikelihood : "—"}
            </div>
            <div className="text-sm text-muted-foreground">Sponsorship</div>
            <Progress
              value={Math.max(0, job.sponsorshipLikelihood)}
              className="mt-2"
            />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <Users className="h-6 w-6 mx-auto mb-2 text-purple-600" />
            <div className="text-3xl font-bold">{job.referrers.length}</div>
            <div className="text-sm text-muted-foreground">Referrers</div>
          </CardContent>
        </Card>
      </div>

      {/* Sponsorship Card */}
      <Card className={getSponsorshipColor()}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {getSponsorshipIcon()}
            Sponsorship: {getSponsorshipLabel()}
            <Badge variant="outline" className="ml-2">
              Confidence: {job.sponsorshipConfidence}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {sponsorshipReasons.length > 0 ? (
            <ul className="space-y-1">
              {sponsorshipReasons.map((r, i) => (
                <li key={i} className="text-sm flex items-start gap-2">
                  <span className="text-muted-foreground">•</span>
                  {r}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Save the job to trigger sponsorship analysis.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Application Status + Score Reasons */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Application Status</CardTitle>
          </CardHeader>
          <CardContent>
            <Select
              value={job.application?.status || "not_started"}
              onValueChange={updateAppStatus}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {APP_STATUSES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Score Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            {scoreReasons.length > 0 ? (
              <ul className="space-y-1">
                {scoreReasons.map((r, i) => (
                  <li key={i} className="text-sm">
                    • {r}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                Scores will be computed when you save the job.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Keywords */}
      <Card>
        <CardHeader>
          <CardTitle>Job Keywords</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div>
              <span className="text-sm font-medium">Keywords:</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {keywords.map((k) => (
                  <Badge key={k} variant="secondary">
                    {k}
                  </Badge>
                ))}
              </div>
            </div>
            <Separator />
            <div>
              <span className="text-sm font-medium">Must-Haves:</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {mustHaves.map((k) => (
                  <Badge key={k} variant="destructive">
                    {k}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function safeParseArray(jsonStr: string): string[] {
  try {
    return JSON.parse(jsonStr || "[]");
  } catch {
    return [];
  }
}
