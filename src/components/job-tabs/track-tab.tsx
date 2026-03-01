"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge, STATUSES, STATUS_LABELS } from "@/components/status-badge";
import { toast } from "sonner";
import { Clock, AlertCircle, CheckCircle2, Users } from "lucide-react";
import type { Job } from "@/app/jobs/[id]/page";
import { formatDistanceToNow } from "date-fns";

interface Props {
  job: Job;
  onUpdate: () => void;
}

export function TrackTab({ job, onUpdate }: Props) {
  const statusCounts = STATUSES.reduce(
    (acc, s) => {
      acc[s] = job.referrers.filter((r) => r.status === s).length;
      return acc;
    },
    {} as Record<string, number>
  );

  const dueReminders = job.referrers.filter(
    (r) => r.reminderAt && new Date(r.reminderAt) <= new Date()
  );

  async function updateStatus(referrerId: string, status: string) {
    try {
      const res = await fetch(`/api/referrers/${referrerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        toast.success(`Status updated to ${STATUS_LABELS[status]}`);
        onUpdate();
      }
    } catch {
      toast.error("Failed to update");
    }
  }

  return (
    <div className="space-y-6 mt-4">
      {/* Status Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Outreach Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
            {STATUSES.map((s) => (
              <div
                key={s}
                className="text-center border rounded p-3"
              >
                <div className="text-2xl font-bold">{statusCounts[s]}</div>
                <div className="text-xs text-muted-foreground">
                  {STATUS_LABELS[s]}
                </div>
              </div>
            ))}
          </div>

          {/* Conversion funnel */}
          <div className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <span>{statusCounts.requested || 0} requested</span>
            <span>→</span>
            <span>{statusCounts.accepted || 0} accepted</span>
            <span>→</span>
            <span>{statusCounts.replied || 0} replied</span>
            <span>→</span>
            <span>{statusCounts.referred || 0} referred</span>
          </div>
        </CardContent>
      </Card>

      {/* Due Reminders */}
      {dueReminders.length > 0 && (
        <Card className="border-yellow-200 bg-yellow-50/50 dark:bg-yellow-950/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-yellow-700">
              <AlertCircle className="h-5 w-5" />
              Due Reminders ({dueReminders.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {dueReminders.map((ref) => (
                <div
                  key={ref.id}
                  className="flex items-center justify-between border rounded p-3 bg-white dark:bg-background"
                >
                  <div>
                    <div className="font-medium">
                      {ref.firstName} {ref.lastName}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {ref.roleTitle} · Status: {STATUS_LABELS[ref.status]}
                    </div>
                    <div className="text-xs text-yellow-600">
                      <Clock className="h-3 w-3 inline mr-1" />
                      Due{" "}
                      {formatDistanceToNow(new Date(ref.reminderAt!), {
                        addSuffix: true,
                      })}
                    </div>
                  </div>
                  <Select
                    value={ref.status}
                    onValueChange={(s) => updateStatus(ref.id, s)}
                  >
                    <SelectTrigger className="w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {STATUS_LABELS[s]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* All Referrers Status Board */}
      <Card>
        <CardHeader>
          <CardTitle>All Referrers</CardTitle>
        </CardHeader>
        <CardContent>
          {job.referrers.length === 0 ? (
            <p className="text-center text-muted-foreground py-6">
              No referrers to track yet.
            </p>
          ) : (
            <div className="space-y-2">
              {[...job.referrers]
                .sort((a, b) => b.rankScore - a.rankScore)
                .map((ref) => (
                  <div
                    key={ref.id}
                    className="flex items-center justify-between border rounded p-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-muted-foreground w-8">
                        {ref.rankScore}
                      </span>
                      <div>
                        <div className="font-medium text-sm">
                          {ref.firstName} {ref.lastName}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {ref.roleTitle}
                          {ref.company ? ` · ${ref.company}` : ""}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {ref.reminderAt &&
                        new Date(ref.reminderAt) <= new Date() && (
                          <Badge
                            variant="destructive"
                            className="text-xs"
                          >
                            <Clock className="h-3 w-3 mr-1" />
                            Follow up
                          </Badge>
                        )}
                      {ref.outreachMessages?.length > 0 && (
                        <Badge variant="outline" className="text-xs">
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          Messages
                        </Badge>
                      )}
                      <Select
                        value={ref.status}
                        onValueChange={(s) => updateStatus(ref.id, s)}
                      >
                        <SelectTrigger className="w-36 h-8">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUSES.map((s) => (
                            <SelectItem key={s} value={s}>
                              {STATUS_LABELS[s]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
