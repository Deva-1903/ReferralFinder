"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Loader2, Eye, Package, Search, Users, MessageSquare, Send, BarChart3, FileOutput } from "lucide-react";
import { OverviewTab } from "@/components/job-tabs/overview-tab";
import { PackTab } from "@/components/job-tabs/pack-tab";
import { ResumeTab } from "@/components/job-tabs/resume-tab";
import { DiscoverTab } from "@/components/job-tabs/discover-tab";
import { ReferrersTab } from "@/components/job-tabs/referrers-tab";
import { OutreachTab } from "@/components/job-tabs/outreach-tab";
import { SpeedModeTab } from "@/components/job-tabs/speed-mode-tab";
import { TrackTab } from "@/components/job-tabs/track-tab";

export interface Job {
  id: string;
  url: string;
  rawText: string;
  companyName: string;
  role: string;
  seniority: string;
  location: string;
  keywords: string;
  mustHaves: string;
  niceToHaves: string;
  teamKeywords: string;
  sponsorshipLikelihood: number;
  sponsorshipConfidence: string;
  sponsorshipReasons: string;
  sponsorshipEvidence: string;
  fitScore: number;
  referralScore: number;
  overallScore: number;
  scoreReasons: string;
  source: string;
  createdAt: string;
  referrers: Referrer[];
  application?: Application | null;
  jobPack?: JobPack | null;
  resumeVersions?: ResumeVersion[];
}

export interface Referrer {
  id: string;
  jobId: string;
  contactId: string | null;
  profileUrl: string;
  firstName: string;
  lastName: string;
  roleTitle: string;
  company: string;
  category: string;
  rankScore: number;
  badges: string;
  status: string;
  lastContactAt: string | null;
  reminderAt: string | null;
  notes: string;
  outreachMessages: OutreachMessage[];
}

export interface OutreachMessage {
  id: string;
  referrerId: string;
  type: string;
  subject: string;
  content: string;
  isEdited: boolean;
  cringeFlags: string;
}

export interface Application {
  id: string;
  status: string;
  appliedAt: string | null;
  notes: string;
}

export interface JobPack {
  id: string;
  resumeReady: boolean;
  answersReady: boolean;
  outreachReady: boolean;
  atsKeywords: string;
  atsMissing: string;
  atsNiceToHave: string;
  atsRiskFlags: string;
  atsMatchScore: number;
  generatedAt: string | null;
}

export interface ResumeVersion {
  id: string;
  tailoredBullets: string;
  keywords: string;
  missingKeywords: string;
  matchScore: number;
}

export default function JobDetailPage() {
  const params = useParams();
  const jobId = params.id as string;
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchJob = useCallback(async () => {
    try {
      const res = await fetch(`/api/jobs/${jobId}`);
      if (res.ok) {
        const data = await res.json();
        setJob(data);
      }
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    fetchJob();
  }, [fetchJob]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="container mx-auto p-6 text-center">
        <h1 className="text-2xl font-bold">Job not found</h1>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-2xl font-bold">{job.role || "Untitled Role"}</h1>
          <Badge variant="outline">{job.seniority || "N/A"}</Badge>
          {job.overallScore > 0 && (
            <Badge variant="default">ROI: {job.overallScore}</Badge>
          )}
        </div>
        <p className="text-muted-foreground">
          {job.companyName || "Unknown Company"}
          {job.location ? ` · ${job.location}` : ""}
          {job.source !== "manual" ? ` · via ${job.source}` : ""}
        </p>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview">
        <TabsList className="grid w-full grid-cols-8">
          <TabsTrigger value="overview" className="gap-1">
            <Eye className="h-3 w-3" />
            <span className="hidden sm:inline">Overview</span>
          </TabsTrigger>
          <TabsTrigger value="resume" className="gap-1">
            <FileOutput className="h-3 w-3" />
            <span className="hidden sm:inline">Resume</span>
          </TabsTrigger>
          <TabsTrigger value="pack" className="gap-1">
            <Package className="h-3 w-3" />
            <span className="hidden sm:inline">Pack</span>
          </TabsTrigger>
          <TabsTrigger value="discover" className="gap-1">
            <Search className="h-3 w-3" />
            <span className="hidden sm:inline">Discover</span>
          </TabsTrigger>
          <TabsTrigger value="referrers" className="gap-1">
            <Users className="h-3 w-3" />
            <span className="hidden sm:inline">Referrers</span>
          </TabsTrigger>
          <TabsTrigger value="outreach" className="gap-1">
            <MessageSquare className="h-3 w-3" />
            <span className="hidden sm:inline">Outreach</span>
          </TabsTrigger>
          <TabsTrigger value="speed" className="gap-1">
            <Send className="h-3 w-3" />
            <span className="hidden sm:inline">Speed</span>
          </TabsTrigger>
          <TabsTrigger value="track" className="gap-1">
            <BarChart3 className="h-3 w-3" />
            <span className="hidden sm:inline">Track</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <OverviewTab job={job} onUpdate={fetchJob} />
        </TabsContent>
        <TabsContent value="resume">
          <ResumeTab job={job} />
        </TabsContent>
        <TabsContent value="pack">
          <PackTab job={job} onUpdate={fetchJob} />
        </TabsContent>
        <TabsContent value="discover">
          <DiscoverTab job={job} onUpdate={fetchJob} />
        </TabsContent>
        <TabsContent value="referrers">
          <ReferrersTab job={job} onUpdate={fetchJob} />
        </TabsContent>
        <TabsContent value="outreach">
          <OutreachTab job={job} onUpdate={fetchJob} />
        </TabsContent>
        <TabsContent value="speed">
          <SpeedModeTab job={job} onUpdate={fetchJob} />
        </TabsContent>
        <TabsContent value="track">
          <TrackTab job={job} onUpdate={fetchJob} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
