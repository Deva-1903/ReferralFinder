"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Briefcase,
  Plus,
  ArrowUpDown,
  TrendingUp,
  Shield,
  Users,
  Loader2,
  ExternalLink,
  Zap,
} from "lucide-react";

interface Job {
  id: string;
  companyName: string;
  role: string;
  seniority: string;
  location: string;
  overallScore: number;
  fitScore: number;
  sponsorshipLikelihood: number;
  sponsorshipConfidence: string;
  referralScore: number;
  source: string;
  createdAt: string;
  application?: { status: string } | null;
  _count?: { referrers: number };
}

const SPONSORSHIP_LABEL: Record<string, string> = {
  HIGH: "Likely",
  MED: "Uncertain",
  LOW: "Unknown",
};

const APP_STATUS_LABELS: Record<string, string> = {
  not_started: "Not Started",
  resume_ready: "Resume Ready",
  applied: "Applied",
  oa: "OA",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
};

export default function DashboardPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState("overallScore");

  useEffect(() => {
    fetchJobs();
  }, [sortBy]);

  async function fetchJobs() {
    setLoading(true);
    try {
      const res = await fetch(`/api/jobs?sort=${sortBy}&order=desc`);
      if (res.ok) {
        const data = await res.json();
        setJobs(data);
      }
    } finally {
      setLoading(false);
    }
  }

  function getSponsorshipColor(likelihood: number) {
    if (likelihood >= 65) return "text-green-600 bg-green-50";
    if (likelihood <= 35) return "text-red-600 bg-red-50";
    return "text-yellow-600 bg-yellow-50";
  }

  function getSponsorshipLabel(likelihood: number) {
    if (likelihood < 0) return "Not analyzed";
    if (likelihood >= 65) return "Likely";
    if (likelihood <= 35) return "Likely No";
    return "Uncertain";
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Briefcase className="h-7 w-7" />
            Job Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">
            Jobs sorted by Best ROI — stop applying randomly.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-48">
              <ArrowUpDown className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="overallScore">Best ROI</SelectItem>
              <SelectItem value="fitScore">Fit Score</SelectItem>
              <SelectItem value="sponsorshipLikelihood">
                Sponsorship
              </SelectItem>
              <SelectItem value="createdAt">Newest</SelectItem>
            </SelectContent>
          </Select>
          <Link href="/jobs/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Job
            </Button>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : jobs.length === 0 ? (
        <Card className="text-center py-16">
          <CardContent>
            <Zap className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">No jobs yet</h2>
            <p className="text-muted-foreground mb-4">
              Add your first job to get started with smart triage and outreach.
            </p>
            <Link href="/jobs/new">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Job
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <Link key={job.id} href={`/jobs/${job.id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-lg truncate">
                          {job.role || "Untitled Role"}
                        </h3>
                        <Badge variant="outline" className="shrink-0">
                          {job.seniority || "N/A"}
                        </Badge>
                        {job.application && (
                          <Badge
                            variant={
                              job.application.status === "offer"
                                ? "default"
                                : "secondary"
                            }
                            className="shrink-0"
                          >
                            {APP_STATUS_LABELS[job.application.status] ||
                              job.application.status}
                          </Badge>
                        )}
                      </div>
                      <p className="text-muted-foreground text-sm">
                        {job.companyName || "Unknown Company"}
                        {job.location ? ` · ${job.location}` : ""}
                      </p>
                    </div>

                    {/* Score cards */}
                    <div className="flex items-center gap-4 shrink-0">
                      {/* Overall ROI */}
                      <div className="text-center w-16">
                        <div className="text-2xl font-bold text-primary">
                          {job.overallScore}
                        </div>
                        <div className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                          <TrendingUp className="h-3 w-3" />
                          ROI
                        </div>
                      </div>

                      {/* Fit */}
                      <div className="text-center w-16">
                        <div className="text-lg font-semibold">
                          {job.fitScore}
                        </div>
                        <div className="text-xs text-muted-foreground">Fit</div>
                        <Progress value={job.fitScore} className="h-1 mt-1" />
                      </div>

                      {/* Sponsorship */}
                      <div className="text-center w-20">
                        <Badge
                          variant="secondary"
                          className={`text-xs ${getSponsorshipColor(job.sponsorshipLikelihood)}`}
                        >
                          <Shield className="h-3 w-3 mr-1" />
                          {getSponsorshipLabel(job.sponsorshipLikelihood)}
                        </Badge>
                      </div>

                      {/* Referrals */}
                      <div className="text-center w-14">
                        <div className="text-lg font-semibold">
                          {job._count?.referrers || 0}
                        </div>
                        <div className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                          <Users className="h-3 w-3" />
                          Refs
                        </div>
                      </div>

                      <ExternalLink className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
