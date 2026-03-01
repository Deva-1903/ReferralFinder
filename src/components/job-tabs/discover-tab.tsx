"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Loader2,
  Search,
  ExternalLink,
  Users,
  Linkedin,
  Globe,
  Upload,
  Sparkles,
  MessageCircle,
  Crown,
  UserCheck,
  Briefcase,
  Star,
} from "lucide-react";
import type { Job } from "@/app/jobs/[id]/page";

interface SearchAction {
  label: string;
  url: string;
  description: string;
  type: "linkedin" | "google";
}

interface Recommendation {
  contactId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  title: string;
  company: string;
  linkedinUrl: string | null;
  category: string;
  rankScore: number;
  badges: string[];
}

interface LinkedInCandidate {
  linkedinUrl: string;
  name: string;
  title: string;
  reason: string;
  category: string;
  score: number;
}

interface Props {
  job: Job;
  onUpdate: () => void;
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  recruiter: <UserCheck className="h-4 w-4 text-green-500" />,
  hiring_manager: <Crown className="h-4 w-4 text-yellow-500" />,
  same_team: <Users className="h-4 w-4 text-blue-500" />,
  adjacent_team: <Briefcase className="h-4 w-4 text-purple-500" />,
  alumni: <Star className="h-4 w-4 text-orange-500" />,
  other: <Users className="h-4 w-4 text-gray-500" />,
};

const CATEGORY_LABELS: Record<string, string> = {
  recruiter: "Recruiter",
  hiring_manager: "Hiring Manager",
  same_team: "Same Team",
  adjacent_team: "Adjacent Team",
  alumni: "Alumni",
  other: "Other",
};

const CATEGORY_COLORS: Record<string, string> = {
  recruiter: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  hiring_manager: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  same_team: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  adjacent_team: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  alumni: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  other: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
};

export function DiscoverTab({ job, onUpdate }: Props) {
  const [searchActions, setSearchActions] = useState<SearchAction[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [totalContacts, setTotalContacts] = useState(0);
  const [totalMatches, setTotalMatches] = useState(0);
  const [loading, setLoading] = useState(true);
  const [bulkUrls, setBulkUrls] = useState("");
  const [adding, setAdding] = useState(false);

  // LinkedIn AI discovery state
  const [linkedinCandidates, setLinkedinCandidates] = useState<LinkedInCandidate[]>([]);
  const [linkedinSearching, setLinkedinSearching] = useState(false);
  const [linkedinTotalFound, setLinkedinTotalFound] = useState(0);
  const [linkedinError, setLinkedinError] = useState<string | null>(null);
  const [addingCandidate, setAddingCandidate] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      // Generate search actions
      const searchRes = await fetch("/api/search-actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: job.companyName,
          role: job.role,
          teamKeywords: safeParseArray(job.teamKeywords),
          location: job.location,
        }),
      });
      if (searchRes.ok) {
        setSearchActions(await searchRes.json());
      }

      // Get contact recommendations
      const recRes = await fetch(`/api/referrers/recommend?jobId=${job.id}`);
      if (recRes.ok) {
        const data = await recRes.json();
        setRecommendations(data.recommendations);
        setTotalContacts(data.totalContacts);
        setTotalMatches(data.totalMatches);
      }
    } finally {
      setLoading(false);
    }
  }

  async function discoverLinkedInReferrals() {
    setLinkedinSearching(true);
    setLinkedinError(null);
    setLinkedinCandidates([]);
    try {
      const res = await fetch("/api/referrers/linkedin-discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: job.id }),
      });
      const data = await res.json();

      if (!res.ok) {
        setLinkedinError(data.error || "Failed to search LinkedIn");
        return;
      }

      setLinkedinCandidates(data.candidates || []);
      setLinkedinTotalFound(data.totalFound || 0);

      if (data.candidates?.length > 0) {
        toast.success(`Found ${data.candidates.length} top referral candidates!`);
      } else {
        toast.info("No matching profiles found. Try the manual search links below.");
      }
    } catch {
      setLinkedinError("Failed to connect to the search service");
    } finally {
      setLinkedinSearching(false);
    }
  }

  async function addLinkedInCandidate(candidate: LinkedInCandidate) {
    setAddingCandidate(candidate.linkedinUrl);
    try {
      const nameParts = candidate.name.split(" ");
      const firstName = nameParts[0] || "";
      const lastName = nameParts.slice(1).join(" ") || "";

      const res = await fetch("/api/referrers/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: job.id,
          input: "",
          referrers: [
            {
              profileUrl: candidate.linkedinUrl,
              firstName,
              lastName,
              roleTitle: candidate.title,
              company: job.companyName,
            },
          ],
        }),
      });
      if (res.ok) {
        toast.success(`Added ${candidate.name} as referrer`);
        onUpdate();
      } else {
        toast.error("Failed to add referrer");
      }
    } catch {
      toast.error("Failed to add referrer");
    } finally {
      setAddingCandidate(null);
    }
  }

  async function addAllLinkedInCandidates() {
    setAdding(true);
    try {
      const referrers = linkedinCandidates.map((c) => {
        const nameParts = c.name.split(" ");
        return {
          profileUrl: c.linkedinUrl,
          firstName: nameParts[0] || "",
          lastName: nameParts.slice(1).join(" ") || "",
          roleTitle: c.title,
          company: job.companyName,
        };
      });

      const res = await fetch("/api/referrers/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: job.id,
          input: "",
          referrers,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        toast.success(`Added ${data.created} referrers`);
        onUpdate();
      } else {
        toast.error("Failed to add referrers");
      }
    } catch {
      toast.error("Failed to add referrers");
    } finally {
      setAdding(false);
    }
  }

  async function addBulkReferrers() {
    if (!bulkUrls.trim()) return;
    setAdding(true);
    try {
      const res = await fetch("/api/referrers/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: job.id, input: bulkUrls }),
      });
      if (res.ok) {
        const data = await res.json();
        toast.success(`Added ${data.created} referrers`);
        setBulkUrls("");
        onUpdate();
      } else {
        toast.error("Failed to add referrers");
      }
    } finally {
      setAdding(false);
    }
  }

  async function addRecommendation(rec: Recommendation) {
    try {
      const res = await fetch("/api/referrers/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: job.id,
          input: "",
          referrers: [
            {
              profileUrl: rec.linkedinUrl || `contact:${rec.contactId}`,
              firstName: rec.firstName,
              lastName: rec.lastName,
              roleTitle: rec.title,
              company: rec.company,
              contactId: rec.contactId,
            },
          ],
        }),
      });
      if (res.ok) {
        toast.success(`Added ${rec.fullName} as referrer`);
        onUpdate();
      }
    } catch {
      toast.error("Failed to add referrer");
    }
  }

  function openAllSearchLinks() {
    // Open max 5 at a time
    const toOpen = searchActions.slice(0, 5);
    toOpen.forEach((action) => {
      window.open(action.url, "_blank");
    });
    toast.success(`Opened ${toOpen.length} search links`);
  }

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  const existingReferrerUrls = new Set(
    job.referrers?.map((r) => r.profileUrl) || []
  );

  return (
    <div className="space-y-6 mt-4">
      {/* AI-Powered LinkedIn Discovery */}
      <Card className="border-2 border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI-Powered Top Referrals
          </CardTitle>
          <CardDescription>
            Automatically search LinkedIn and use AI to find the top 8 people
            to reach out to for a referral at{" "}
            <span className="font-semibold">{job.companyName}</span>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Results */}
          {linkedinCandidates.length > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  Found {linkedinTotalFound} profiles, AI selected top{" "}
                  {linkedinCandidates.length}
                </p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={discoverLinkedInReferrals}
                    disabled={linkedinSearching}
                  >
                    {linkedinSearching ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-1" />
                    ) : (
                      <Search className="h-4 w-4 mr-1" />
                    )}
                    Re-search
                  </Button>
                  <Button
                    size="sm"
                    onClick={addAllLinkedInCandidates}
                    disabled={adding}
                  >
                    {adding ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-1" />
                    ) : (
                      <Users className="h-4 w-4 mr-1" />
                    )}
                    Add All
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {linkedinCandidates.map((candidate, idx) => {
                  const alreadyAdded = existingReferrerUrls.has(
                    candidate.linkedinUrl
                  );
                  return (
                    <div
                      key={candidate.linkedinUrl}
                      className="border rounded-lg p-4 space-y-3 hover:shadow-md transition-shadow"
                    >
                      {/* Header */}
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <span className="flex items-center justify-center h-7 w-7 rounded-full bg-primary/10 text-primary text-sm font-bold">
                            {idx + 1}
                          </span>
                          <div>
                            <div className="font-semibold text-sm">
                              {candidate.name}
                            </div>
                            <div className="text-xs text-muted-foreground line-clamp-1">
                              {candidate.title}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-lg font-bold text-primary">
                            {candidate.score}
                          </span>
                        </div>
                      </div>

                      {/* Category badge */}
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                            CATEGORY_COLORS[candidate.category] || CATEGORY_COLORS.other
                          }`}
                        >
                          {CATEGORY_ICONS[candidate.category] || CATEGORY_ICONS.other}
                          {CATEGORY_LABELS[candidate.category] || candidate.category}
                        </span>
                      </div>

                      {/* AI Reason */}
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {candidate.reason}
                      </p>

                      {/* Action buttons */}
                      <div className="flex items-center gap-2 pt-1">
                        <a
                          href={candidate.linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1"
                        >
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full gap-1"
                          >
                            <Linkedin className="h-3.5 w-3.5 text-blue-600" />
                            View Profile
                          </Button>
                        </a>
                        <a
                          href={`https://www.linkedin.com/messaging/compose/?recipient=${encodeURIComponent(
                            candidate.linkedinUrl.split("/in/")[1]?.replace(/\/$/, "") || ""
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button size="sm" variant="outline" className="gap-1">
                            <MessageCircle className="h-3.5 w-3.5" />
                          </Button>
                        </a>
                        {alreadyAdded ? (
                          <Button size="sm" disabled variant="secondary">
                            Added
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => addLinkedInCandidate(candidate)}
                            disabled={addingCandidate === candidate.linkedinUrl}
                          >
                            {addingCandidate === candidate.linkedinUrl ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              "Add"
                            )}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="text-center space-y-4 py-4">
              {linkedinError ? (
                <div className="space-y-2">
                  <p className="text-sm text-destructive">{linkedinError}</p>
                  {linkedinError.includes("SERPER_API_KEY") && (
                    <div className="text-xs text-muted-foreground bg-muted rounded-lg p-4 text-left space-y-2">
                      <p className="font-medium">Setup instructions:</p>
                      <ol className="list-decimal list-inside space-y-1">
                        <li>
                          Go to{" "}
                          <a
                            href="https://serper.dev"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary underline"
                          >
                            serper.dev
                          </a>{" "}
                          and create a free account (2,500 free searches)
                        </li>
                        <li>Copy your API key</li>
                        <li>
                          Add <code>SERPER_API_KEY=your_key</code> to your{" "}
                          <code>.env</code> file
                        </li>
                        <li>Restart the dev server</li>
                      </ol>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="flex justify-center">
                    <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                      <Sparkles className="h-8 w-8 text-primary" />
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-medium">
                      Find the best people to ask for a referral
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      We&apos;ll search LinkedIn via Google, then use AI to pick
                      the top 8 people most likely to help you get referred.
                    </p>
                  </div>
                </>
              )}
              <Button
                onClick={discoverLinkedInReferrals}
                disabled={linkedinSearching}
                size="lg"
                className="gap-2"
              >
                {linkedinSearching ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Searching LinkedIn & ranking with AI...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Find Top 8 Referrals
                  </>
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Contact Recommendations */}
      {recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Recommended from Your Contacts
            </CardTitle>
            <CardDescription>
              {totalMatches} contacts match {job.companyName} out of{" "}
              {totalContacts} total. Top {recommendations.length} shown.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recommendations.map((rec) => (
                <div
                  key={rec.contactId}
                  className="flex items-center justify-between border rounded p-3"
                >
                  <div>
                    <div className="font-medium">{rec.fullName}</div>
                    <div className="text-sm text-muted-foreground">
                      {rec.title} at {rec.company}
                    </div>
                    <div className="flex gap-1 mt-1">
                      {rec.badges.map((b) => (
                        <Badge key={b} variant="secondary" className="text-xs">
                          {b}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold">{rec.rankScore}</span>
                    <Button
                      size="sm"
                      onClick={() => addRecommendation(rec)}
                    >
                      Add
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Search Links */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Manual Search Actions
          </CardTitle>
          <CardDescription>
            Click links to search LinkedIn/Google manually. Find promising
            profiles and paste their URLs below.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex justify-end mb-3">
            <Button
              variant="outline"
              size="sm"
              onClick={openAllSearchLinks}
            >
              <ExternalLink className="h-4 w-4 mr-1" />
              Open First 5 Links
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {searchActions.map((action, i) => (
              <a
                key={i}
                href={action.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 border rounded hover:bg-muted/50 transition-colors"
              >
                {action.type === "linkedin" ? (
                  <Linkedin className="h-4 w-4 text-blue-600 shrink-0" />
                ) : (
                  <Globe className="h-4 w-4 text-green-600 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="font-medium text-sm truncate">
                    {action.label}
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    {action.description}
                  </div>
                </div>
                <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" />
              </a>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Bulk Paste */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Add Referrers (Bulk Paste)
          </CardTitle>
          <CardDescription>
            Paste LinkedIn profile URLs (one per line). Names and other info can
            be mixed in — we&apos;ll extract URLs.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            rows={6}
            value={bulkUrls}
            onChange={(e) => setBulkUrls(e.target.value)}
            placeholder={`https://www.linkedin.com/in/alice-smith\nhttps://www.linkedin.com/in/bob-johnson\nJane Doe - https://linkedin.com/in/jane-doe`}
            className="font-mono text-sm"
          />
          <Button onClick={addBulkReferrers} disabled={adding || !bulkUrls.trim()}>
            {adding ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Users className="h-4 w-4 mr-2" />
            )}
            Add Referrers
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function safeParseArray(str: string): string[] {
  try {
    return JSON.parse(str || "[]");
  } catch {
    return [];
  }
}
