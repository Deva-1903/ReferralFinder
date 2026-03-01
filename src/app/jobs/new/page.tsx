"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Sparkles, Save, Plus, X } from "lucide-react";

interface ExtractedFields {
  company: string;
  role: string;
  seniority: string;
  location: string;
  keywords: string[];
  mustHaves: string[];
  niceToHaves: string[];
  teamKeywords: string[];
}

export default function NewJobPage() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [rawText, setRawText] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fields, setFields] = useState<ExtractedFields>({
    company: "",
    role: "",
    seniority: "",
    location: "",
    keywords: [],
    mustHaves: [],
    niceToHaves: [],
    teamKeywords: [],
  });
  const [extracted, setExtracted] = useState(false);
  const [tagInputs, setTagInputs] = useState({
    keywords: "",
    mustHaves: "",
    niceToHaves: "",
    teamKeywords: "",
  });

  async function handleExtract() {
    if (!rawText.trim()) {
      toast.error("Please paste the job description first");
      return;
    }
    setExtracting(true);
    try {
      const res = await fetch("/api/ai/extract-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, rawText }),
      });
      if (res.ok) {
        const data = await res.json();
        setFields(data);
        setExtracted(true);
        toast.success("Fields extracted! Review and save.");
      } else {
        toast.error("Extraction failed — check your OpenAI key");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setExtracting(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url,
          rawText,
          companyName: fields.company,
          role: fields.role,
          seniority: fields.seniority,
          location: fields.location,
          keywords: fields.keywords,
          mustHaves: fields.mustHaves,
          niceToHaves: fields.niceToHaves,
          teamKeywords: fields.teamKeywords,
        }),
      });
      if (res.ok) {
        const job = await res.json();
        toast.success("Job saved! Generating application pack...");
        router.push(`/jobs/${job.id}`);
      } else {
        toast.error("Failed to save job");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  }

  function addTag(
    field: "keywords" | "mustHaves" | "niceToHaves" | "teamKeywords"
  ) {
    const val = tagInputs[field].trim();
    if (val && !fields[field].includes(val)) {
      setFields({ ...fields, [field]: [...fields[field], val] });
      setTagInputs({ ...tagInputs, [field]: "" });
    }
  }

  function removeTag(
    field: "keywords" | "mustHaves" | "niceToHaves" | "teamKeywords",
    value: string
  ) {
    setFields({
      ...fields,
      [field]: fields[field].filter((v) => v !== value),
    });
  }

  function TagEditor({
    field,
    label,
  }: {
    field: "keywords" | "mustHaves" | "niceToHaves" | "teamKeywords";
    label: string;
  }) {
    return (
      <div className="space-y-2">
        <Label>{label}</Label>
        <div className="flex gap-2">
          <Input
            value={tagInputs[field]}
            onChange={(e) =>
              setTagInputs({ ...tagInputs, [field]: e.target.value })
            }
            placeholder={`Add ${label.toLowerCase()}...`}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addTag(field);
              }
            }}
          />
          <Button size="sm" variant="outline" onClick={() => addTag(field)}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {fields[field].map((tag) => (
            <Badge
              key={tag}
              variant="secondary"
              className="cursor-pointer"
              onClick={() => removeTag(field, tag)}
            >
              {tag} <X className="h-3 w-3 ml-1" />
            </Badge>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-3xl">
      <h1 className="text-3xl font-bold mb-6">Add New Job</h1>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Job Details</CardTitle>
          <CardDescription>
            Paste the job URL and full description. AI will extract structured
            fields.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Job URL</Label>
            <Input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://careers.company.com/job/..."
            />
          </div>
          <div className="space-y-2">
            <Label>Job Description (paste full text)</Label>
            <Textarea
              rows={12}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste the complete job description here..."
              className="font-mono text-sm"
            />
          </div>
          <Button
            onClick={handleExtract}
            disabled={extracting || !rawText.trim()}
            variant="secondary"
          >
            {extracting ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 mr-2" />
            )}
            Extract Fields with AI
          </Button>
        </CardContent>
      </Card>

      {(extracted || fields.company) && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Extracted Fields</CardTitle>
            <CardDescription>Review and edit before saving.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Company</Label>
                <Input
                  value={fields.company}
                  onChange={(e) =>
                    setFields({ ...fields, company: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Input
                  value={fields.role}
                  onChange={(e) =>
                    setFields({ ...fields, role: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Seniority</Label>
                <Input
                  value={fields.seniority}
                  onChange={(e) =>
                    setFields({ ...fields, seniority: e.target.value })
                  }
                  placeholder="intern, junior, mid, senior, staff..."
                />
              </div>
              <div className="space-y-2">
                <Label>Location</Label>
                <Input
                  value={fields.location}
                  onChange={(e) =>
                    setFields({ ...fields, location: e.target.value })
                  }
                />
              </div>
            </div>

            <TagEditor field="keywords" label="Keywords" />
            <TagEditor field="mustHaves" label="Must-Have Skills" />
            <TagEditor field="niceToHaves" label="Nice-to-Have" />
            <TagEditor field="teamKeywords" label="Team Keywords" />
          </CardContent>
        </Card>
      )}

      <Button
        onClick={handleSave}
        disabled={saving || (!fields.company && !rawText.trim())}
        className="w-full"
        size="lg"
      >
        {saving ? (
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        ) : (
          <Save className="h-4 w-4 mr-2" />
        )}
        Save Job & Generate Pack
      </Button>
    </div>
  );
}
