"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, Sparkles, Copy, Edit2, Save, AlertTriangle, Mail } from "lucide-react";
import type { Job, Referrer, OutreachMessage } from "@/app/jobs/[id]/page";

interface CringeFlag {
  type: string;
  message: string;
  suggestion: string;
}

interface Props {
  job: Job;
  onUpdate: () => void;
}

const TYPE_LABELS: Record<string, string> = {
  connection_request: "Connection Request (≤300 chars)",
  after_accept: "After Accept (≤500 chars)",
  follow_up: "Follow-Up (≤500 chars)",
  cold_email: "Cold Email",
};

export function OutreachTab({ job, onUpdate }: Props) {
  const [selectedRefId, setSelectedRefId] = useState(
    job.referrers[0]?.id || ""
  );
  const [generating, setGenerating] = useState(false);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const selectedReferrer = job.referrers.find((r) => r.id === selectedRefId);

  async function generateOutreach() {
    if (!selectedRefId) return;
    setGenerating(true);
    try {
      const res = await fetch("/api/ai/generate-outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ referrerId: selectedRefId }),
      });
      if (res.ok) {
        toast.success("Outreach messages generated!");
        onUpdate();
      } else {
        toast.error("Failed to generate — check OpenAI key");
      }
    } finally {
      setGenerating(false);
    }
  }

  async function saveEdit(msgId: string) {
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/outreach/${msgId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: editContent }),
      });
      if (res.ok) {
        toast.success("Message updated");
        setEditingMsgId(null);
        onUpdate();
      }
    } finally {
      setSavingEdit(false);
    }
  }

  function copyMessage(msg: OutreachMessage) {
    const text =
      msg.type === "cold_email" && msg.subject
        ? `Subject: ${msg.subject}\n\n${msg.content}`
        : msg.content;
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard!");
  }

  return (
    <div className="space-y-6 mt-4">
      {/* Referrer selector */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Outreach Messages
          </CardTitle>
          <CardDescription>
            Select a referrer and generate personalized outreach with cringe
            detection.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3">
            <Select value={selectedRefId} onValueChange={setSelectedRefId}>
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="Select referrer..." />
              </SelectTrigger>
              <SelectContent>
                {job.referrers.map((ref) => (
                  <SelectItem key={ref.id} value={ref.id}>
                    {ref.firstName} {ref.lastName} —{" "}
                    {ref.roleTitle || ref.category}
                    {" "}({ref.rankScore})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              onClick={generateOutreach}
              disabled={generating || !selectedRefId}
            >
              {generating ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4 mr-2" />
              )}
              {selectedReferrer?.outreachMessages?.length
                ? "Regenerate"
                : "Generate"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Messages */}
      {selectedReferrer?.outreachMessages?.length ? (
        selectedReferrer.outreachMessages.map((msg) => {
          const cringeFlags: CringeFlag[] = safeParseArray(msg.cringeFlags);
          const isEditing = editingMsgId === msg.id;
          const maxLen =
            msg.type === "connection_request"
              ? 300
              : msg.type === "cold_email"
                ? 1000
                : 500;

          return (
            <Card key={msg.id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center justify-between">
                  <span>{TYPE_LABELS[msg.type] || msg.type}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      {msg.content.length}/{maxLen} chars
                    </span>
                    {msg.isEdited && (
                      <Badge variant="outline" className="text-xs">
                        Edited
                      </Badge>
                    )}
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {msg.type === "cold_email" && msg.subject && (
                  <div className="text-sm">
                    <span className="font-medium">Subject:</span> {msg.subject}
                  </div>
                )}

                {isEditing ? (
                  <div className="space-y-2">
                    <Textarea
                      rows={4}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      maxLength={maxLen}
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => saveEdit(msg.id)}
                        disabled={savingEdit}
                      >
                        {savingEdit ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Save className="h-3 w-3 mr-1" />
                        )}
                        Save
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingMsgId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm bg-muted/50 p-3 rounded whitespace-pre-wrap">
                    {msg.content}
                  </p>
                )}

                {/* Cringe flags */}
                {cringeFlags.length > 0 && (
                  <div className="space-y-1">
                    {cringeFlags.map((flag, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2 text-xs text-yellow-700 bg-yellow-50 dark:bg-yellow-950/20 p-2 rounded"
                      >
                        <AlertTriangle className="h-3 w-3 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-medium">{flag.message}</span>
                          <br />
                          <span className="text-yellow-600">
                            💡 {flag.suggestion}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copyMessage(msg)}
                  >
                    <Copy className="h-3 w-3 mr-1" />
                    Copy
                  </Button>
                  {!isEditing && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingMsgId(msg.id);
                        setEditContent(msg.content);
                      }}
                    >
                      <Edit2 className="h-3 w-3 mr-1" />
                      Edit
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })
      ) : selectedRefId ? (
        <Card className="text-center py-8">
          <CardContent>
            <p className="text-muted-foreground">
              No messages yet. Click &quot;Generate&quot; to create outreach
              messages for this referrer.
            </p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function safeParseArray(str: string): CringeFlag[] {
  try {
    return JSON.parse(str || "[]");
  } catch {
    return [];
  }
}
