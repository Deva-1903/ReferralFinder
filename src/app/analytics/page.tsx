"use client";

import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Loader2, BarChart3, TrendingUp, Users, Briefcase } from "lucide-react";

interface Job {
  id: string;
  companyName: string;
  role: string;
  overallScore: number;
  fitScore: number;
  sponsorshipLikelihood: number;
  createdAt: string;
  application?: { status: string } | null;
  _count?: { referrers: number };
}

export default function AnalyticsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJobs();
  }, []);

  async function fetchJobs() {
    try {
      const res = await fetch("/api/jobs");
      if (res.ok) {
        setJobs(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const totalJobs = jobs.length;
  const totalReferrers = jobs.reduce(
    (sum, j) => sum + (j._count?.referrers || 0),
    0
  );
  const applied = jobs.filter(
    (j) => j.application && j.application.status !== "not_started"
  ).length;
  const avgScore =
    totalJobs > 0
      ? Math.round(
          jobs.reduce((sum, j) => sum + j.overallScore, 0) / totalJobs
        )
      : 0;

  const statusCounts: Record<string, number> = {};
  for (const j of jobs) {
    const s = j.application?.status || "not_started";
    statusCounts[s] = (statusCounts[s] || 0) + 1;
  }

  return (
    <div className="container mx-auto p-6 max-w-5xl">
      <h1 className="text-3xl font-bold mb-6 flex items-center gap-2">
        <BarChart3 className="h-7 w-7" />
        Analytics
      </h1>

      {/* Top-level Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6 text-center">
            <Briefcase className="h-6 w-6 mx-auto mb-2 text-primary" />
            <div className="text-3xl font-bold">{totalJobs}</div>
            <div className="text-sm text-muted-foreground">Total Jobs</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <Users className="h-6 w-6 mx-auto mb-2 text-blue-600" />
            <div className="text-3xl font-bold">{totalReferrers}</div>
            <div className="text-sm text-muted-foreground">Total Referrers</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <TrendingUp className="h-6 w-6 mx-auto mb-2 text-green-600" />
            <div className="text-3xl font-bold">{applied}</div>
            <div className="text-sm text-muted-foreground">Applied</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <BarChart3 className="h-6 w-6 mx-auto mb-2 text-purple-600" />
            <div className="text-3xl font-bold">{avgScore}</div>
            <div className="text-sm text-muted-foreground">Avg ROI Score</div>
          </CardContent>
        </Card>
      </div>

      {/* Application Pipeline */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Application Pipeline</CardTitle>
          <CardDescription>
            Track your application progress across all jobs.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { key: "not_started", label: "Not Started", color: "bg-gray-400" },
              { key: "resume_ready", label: "Resume Ready", color: "bg-blue-400" },
              { key: "applied", label: "Applied", color: "bg-indigo-500" },
              { key: "oa", label: "Online Assessment", color: "bg-purple-500" },
              { key: "interview", label: "Interview", color: "bg-yellow-500" },
              { key: "offer", label: "Offer", color: "bg-green-500" },
              { key: "rejected", label: "Rejected", color: "bg-red-400" },
            ].map((s) => {
              const count = statusCounts[s.key] || 0;
              const pct = totalJobs > 0 ? (count / totalJobs) * 100 : 0;
              return (
                <div key={s.key} className="flex items-center gap-3">
                  <span className="text-sm w-36">{s.label}</span>
                  <Progress value={pct} className="flex-1" />
                  <span className="text-sm font-medium w-10 text-right">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Score Distribution */}
      <Card>
        <CardHeader>
          <CardTitle>Job ROI Score Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[
              { label: "80-100 (Excellent)", min: 80, max: 101 },
              { label: "60-79 (Good)", min: 60, max: 80 },
              { label: "40-59 (Average)", min: 40, max: 60 },
              { label: "20-39 (Below Average)", min: 20, max: 40 },
              { label: "0-19 (Low Priority)", min: 0, max: 20 },
            ].map((range) => {
              const count = jobs.filter(
                (j) =>
                  j.overallScore >= range.min && j.overallScore < range.max
              ).length;
              return (
                <div key={range.label} className="flex items-center gap-3">
                  <span className="text-sm w-44">{range.label}</span>
                  <div className="flex-1 bg-muted rounded-full h-4 overflow-hidden">
                    <div
                      className="bg-primary h-full rounded-full transition-all"
                      style={{
                        width: `${totalJobs > 0 ? (count / totalJobs) * 100 : 0}%`,
                      }}
                    />
                  </div>
                  <span className="text-sm font-medium w-8 text-right">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
