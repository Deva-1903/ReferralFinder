"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2, Edit2, Save, Trash2, ExternalLink } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import type { Job, Referrer } from "@/app/jobs/[id]/page";

interface Props {
  job: Job;
  onUpdate: () => void;
}

export function ReferrersTab({ job, onUpdate }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState({
    firstName: "",
    lastName: "",
    roleTitle: "",
    company: "",
  });
  const [saving, setSaving] = useState(false);

  function startEdit(ref: Referrer) {
    setEditingId(ref.id);
    setEditData({
      firstName: ref.firstName,
      lastName: ref.lastName,
      roleTitle: ref.roleTitle,
      company: ref.company,
    });
  }

  async function saveEdit(refId: string) {
    setSaving(true);
    try {
      const res = await fetch(`/api/referrers/${refId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editData),
      });
      if (res.ok) {
        toast.success("Referrer updated and re-ranked");
        setEditingId(null);
        onUpdate();
      }
    } finally {
      setSaving(false);
    }
  }

  async function deleteReferrer(refId: string) {
    if (!confirm("Remove this referrer?")) return;
    await fetch(`/api/referrers/${refId}`, { method: "DELETE" });
    toast.success("Referrer removed");
    onUpdate();
  }

  const sortedReferrers = [...job.referrers].sort(
    (a, b) => b.rankScore - a.rankScore
  );

  return (
    <div className="space-y-4 mt-4">
      <Card>
        <CardHeader>
          <CardTitle>
            Referrers ({sortedReferrers.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {sortedReferrers.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No referrers yet. Go to the Discover tab to find and add referrers.
            </p>
          ) : (
            <div className="space-y-3">
              {sortedReferrers.map((ref, idx) => {
                const badges = safeParseArray(ref.badges);
                const isEditing = editingId === ref.id;

                return (
                  <div
                    key={ref.id}
                    className="border rounded p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold text-muted-foreground">
                          #{idx + 1}
                        </span>
                        {isEditing ? (
                          <div className="grid grid-cols-2 gap-2">
                            <Input
                              placeholder="First name"
                              value={editData.firstName}
                              onChange={(e) =>
                                setEditData({
                                  ...editData,
                                  firstName: e.target.value,
                                })
                              }
                            />
                            <Input
                              placeholder="Last name"
                              value={editData.lastName}
                              onChange={(e) =>
                                setEditData({
                                  ...editData,
                                  lastName: e.target.value,
                                })
                              }
                            />
                            <Input
                              placeholder="Role/Title"
                              value={editData.roleTitle}
                              onChange={(e) =>
                                setEditData({
                                  ...editData,
                                  roleTitle: e.target.value,
                                })
                              }
                            />
                            <Input
                              placeholder="Company"
                              value={editData.company}
                              onChange={(e) =>
                                setEditData({
                                  ...editData,
                                  company: e.target.value,
                                })
                              }
                            />
                          </div>
                        ) : (
                          <div>
                            <div className="font-medium">
                              {ref.firstName} {ref.lastName}
                              {!ref.firstName && !ref.lastName && (
                                <span className="text-muted-foreground italic">
                                  (name not set)
                                </span>
                              )}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {ref.roleTitle || "Unknown role"}
                              {ref.company ? ` at ${ref.company}` : ""}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xl font-bold text-primary">
                          {ref.rankScore}
                        </span>
                        <StatusBadge status={ref.status} />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      <Badge variant="outline" className="text-xs">
                        {ref.category.replace(/_/g, " ")}
                      </Badge>
                      {badges.map((b) => (
                        <Badge key={b} variant="secondary" className="text-xs">
                          {b}
                        </Badge>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      {isEditing ? (
                        <>
                          <Button
                            size="sm"
                            onClick={() => saveEdit(ref.id)}
                            disabled={saving}
                          >
                            {saving ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Save className="h-3 w-3 mr-1" />
                            )}
                            Save
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditingId(null)}
                          >
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => startEdit(ref)}
                          >
                            <Edit2 className="h-3 w-3 mr-1" />
                            Edit
                          </Button>
                          {ref.profileUrl && !ref.profileUrl.startsWith("contact:") && (
                            <a
                              href={ref.profileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Button size="sm" variant="ghost">
                                <ExternalLink className="h-3 w-3 mr-1" />
                                Profile
                              </Button>
                            </a>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive"
                            onClick={() => deleteReferrer(ref.id)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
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
