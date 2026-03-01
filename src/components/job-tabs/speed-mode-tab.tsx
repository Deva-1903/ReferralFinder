"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { StatusBadge, STATUSES, STATUS_LABELS } from "@/components/status-badge";
import { toast } from "sonner";
import {
  Copy,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  Keyboard,
  Zap,
} from "lucide-react";
import type { Job, Referrer } from "@/app/jobs/[id]/page";

interface Props {
  job: Job;
  onUpdate: () => void;
}

const MESSAGE_TYPE_ORDER = ["connection_request", "after_accept", "follow_up", "cold_email"];
const MESSAGE_TYPE_LABELS: Record<string, string> = {
  connection_request: "Connection Request",
  after_accept: "After Accept",
  follow_up: "Follow-Up",
  cold_email: "Cold Email",
};

export function SpeedModeTab({ job, onUpdate }: Props) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showShortcuts, setShowShortcuts] = useState(false);

  const sortedReferrers = [...job.referrers].sort(
    (a, b) => b.rankScore - a.rankScore
  );

  const current = sortedReferrers[currentIndex];

  const copyBestNote = useCallback(() => {
    if (!current?.outreachMessages?.length) {
      toast.error("No messages to copy");
      return;
    }

    // Pick the best message based on status
    let bestType = "connection_request";
    if (current.status === "accepted") bestType = "after_accept";
    else if (current.status === "replied") bestType = "follow_up";

    const msg =
      current.outreachMessages.find((m) => m.type === bestType) ||
      current.outreachMessages[0];

    const text =
      msg.type === "cold_email" && msg.subject
        ? `Subject: ${msg.subject}\n\n${msg.content}`
        : msg.content;

    navigator.clipboard.writeText(text);
    toast.success(`${MESSAGE_TYPE_LABELS[msg.type]} copied!`);
  }, [current]);

  const openProfile = useCallback(() => {
    if (current?.profileUrl && !current.profileUrl.startsWith("contact:")) {
      window.open(current.profileUrl, "_blank");
    } else {
      toast.error("No profile URL");
    }
  }, [current]);

  const goNext = useCallback(() => {
    if (currentIndex < sortedReferrers.length - 1) {
      setCurrentIndex((i) => i + 1);
    }
  }, [currentIndex, sortedReferrers.length]);

  const goPrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((i) => i - 1);
    }
  }, [currentIndex]);

  const setStatus = useCallback(
    async (status: string) => {
      if (!current) return;
      try {
        const res = await fetch(`/api/referrers/${current.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        });
        if (res.ok) {
          toast.success(`Status → ${STATUS_LABELS[status] || status}`);
          onUpdate();
        }
      } catch {
        toast.error("Failed to update");
      }
    },
    [current, onUpdate]
  );

  // Keyboard shortcuts
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;

      const key = e.key.toLowerCase();
      if (key === "c") {
        e.preventDefault();
        copyBestNote();
      } else if (key === "o") {
        e.preventDefault();
        openProfile();
      } else if (key === "n") {
        e.preventDefault();
        goNext();
      } else if (key === "p") {
        e.preventDefault();
        goPrev();
      } else if (key >= "1" && key <= "6") {
        e.preventDefault();
        const statusMap = STATUSES;
        const idx = parseInt(key) - 1;
        if (idx < statusMap.length) {
          setStatus(statusMap[idx]);
        }
      }
    }

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [copyBestNote, openProfile, goNext, goPrev, setStatus]);

  if (sortedReferrers.length === 0) {
    return (
      <Card className="mt-4 text-center py-12">
        <CardContent>
          <Zap className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
          <h3 className="font-semibold text-lg">No referrers to work through</h3>
          <p className="text-muted-foreground">
            Add referrers in the Discover tab first.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!current) return null;

  const badges = safeParseArray(current.badges);
  const sortedMessages = [...(current.outreachMessages || [])].sort(
    (a, b) =>
      MESSAGE_TYPE_ORDER.indexOf(a.type) - MESSAGE_TYPE_ORDER.indexOf(b.type)
  );

  return (
    <div className="mt-4 space-y-4">
      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={goPrev}
          disabled={currentIndex === 0}
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          Prev (P)
        </Button>
        <span className="text-sm text-muted-foreground">
          {currentIndex + 1} of {sortedReferrers.length}
        </span>
        <Button
          variant="outline"
          onClick={goNext}
          disabled={currentIndex >= sortedReferrers.length - 1}
        >
          Next (N)
          <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </div>

      {/* Current referrer card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div>
              <span className="text-xl">
                {current.firstName} {current.lastName}
              </span>
              <span className="text-muted-foreground text-sm ml-2">
                Score: {current.rankScore}
              </span>
            </div>
            <StatusBadge status={current.status} />
          </CardTitle>
          <CardDescription>
            {current.roleTitle || "Unknown role"}
            {current.company ? ` at ${current.company}` : ""}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-1">
            <Badge variant="outline">
              {current.category.replace(/_/g, " ")}
            </Badge>
            {badges.map((b) => (
              <Badge key={b} variant="secondary" className="text-xs">
                {b}
              </Badge>
            ))}
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <Button onClick={copyBestNote} className="flex-1">
              <Copy className="h-4 w-4 mr-2" />
              Copy Note (C)
            </Button>
            <Button
              variant="outline"
              onClick={openProfile}
              className="flex-1"
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              Open Profile (O)
            </Button>
          </div>

          {/* Status buttons */}
          <div>
            <span className="text-sm font-medium mb-2 block">
              Set Status (1-6):
            </span>
            <div className="grid grid-cols-3 gap-2">
              {STATUSES.map((s, i) => (
                <Button
                  key={s}
                  variant={current.status === s ? "default" : "outline"}
                  size="sm"
                  onClick={() => setStatus(s)}
                >
                  <span className="text-xs mr-1">{i + 1}</span>
                  {STATUS_LABELS[s]}
                </Button>
              ))}
            </div>
          </div>

          <Separator />

          {/* Messages */}
          {sortedMessages.length > 0 ? (
            <div className="space-y-3">
              {sortedMessages.map((msg) => (
                <div key={msg.id} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">
                      {MESSAGE_TYPE_LABELS[msg.type] || msg.type}
                      <span className="ml-2">
                        ({msg.content.length} chars)
                      </span>
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        navigator.clipboard.writeText(msg.content);
                        toast.success("Copied!");
                      }}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                  <p className="text-sm bg-muted/50 p-2 rounded whitespace-pre-wrap">
                    {msg.content}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center">
              No messages — generate outreach in the Outreach tab.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Keyboard shortcuts help */}
      <Button
        variant="ghost"
        size="sm"
        className="w-full"
        onClick={() => setShowShortcuts(!showShortcuts)}
      >
        <Keyboard className="h-4 w-4 mr-2" />
        {showShortcuts ? "Hide" : "Show"} Keyboard Shortcuts
      </Button>

      {showShortcuts && (
        <Card>
          <CardContent className="pt-4">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <kbd className="px-2 py-1 bg-muted rounded text-xs">C</kbd>{" "}
                Copy best note
              </div>
              <div>
                <kbd className="px-2 py-1 bg-muted rounded text-xs">O</kbd>{" "}
                Open profile
              </div>
              <div>
                <kbd className="px-2 py-1 bg-muted rounded text-xs">N</kbd>{" "}
                Next referrer
              </div>
              <div>
                <kbd className="px-2 py-1 bg-muted rounded text-xs">P</kbd>{" "}
                Previous referrer
              </div>
              <div>
                <kbd className="px-2 py-1 bg-muted rounded text-xs">1</kbd>{" "}
                Not Contacted
              </div>
              <div>
                <kbd className="px-2 py-1 bg-muted rounded text-xs">2</kbd>{" "}
                Requested
              </div>
              <div>
                <kbd className="px-2 py-1 bg-muted rounded text-xs">3</kbd>{" "}
                Accepted
              </div>
              <div>
                <kbd className="px-2 py-1 bg-muted rounded text-xs">4</kbd>{" "}
                Replied
              </div>
              <div>
                <kbd className="px-2 py-1 bg-muted rounded text-xs">5</kbd>{" "}
                Referred
              </div>
              <div>
                <kbd className="px-2 py-1 bg-muted rounded text-xs">6</kbd>{" "}
                Rejected
              </div>
            </div>
          </CardContent>
        </Card>
      )}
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
