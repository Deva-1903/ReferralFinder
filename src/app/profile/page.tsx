"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Loader2,
  Save,
  GraduationCap,
  FileText,
  Plus,
  X,
  Trash2,
  Briefcase,
  FolderGit2,
  BookOpen,
  Upload,
  Sparkles,
} from "lucide-react";

interface StudentProfile {
  school: string;
  graduationDate: string | null;
  degreeLevel: string;
  workAuthStatus: string;
  workAuthStart: string | null;
  workAuthEnd: string | null;
  sponsorshipRequired: string;
  preferredLocations: string;
  preferredRoles: string;
  seekingType: string;
  constraints: string;
  highlights: string;
  skills: string;
  projects: string;
}

interface ResumeBase {
  id: string;
  name: string;
  content: string;
  bullets: string;
  createdAt: string;
}

interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string;
  bullets: string; // JSON
  order: number;
}

interface ProjectItem {
  id: string;
  name: string;
  description: string;
  techStack: string; // JSON
  bullets: string; // JSON
  url: string | null;
  order: number;
}

interface EducationItem {
  id: string;
  school: string;
  degree: string;
  field: string;
  gpa: string | null;
  startDate: string;
  endDate: string;
  highlights: string; // JSON
  order: number;
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Resume uploads
  const [resumes, setResumes] = useState<ResumeBase[]>([]);
  const [resumeText, setResumeText] = useState("");
  const [resumeName, setResumeName] = useState("");
  const [uploading, setUploading] = useState(false);

  // Experience pool
  const [experiences, setExperiences] = useState<ExperienceItem[]>([]);
  const [projectItems, setProjectItems] = useState<ProjectItem[]>([]);
  const [educationItems, setEducationItems] = useState<EducationItem[]>([]);

  // Tag inputs
  const [skillInput, setSkillInput] = useState("");
  const [locationInput, setLocationInput] = useState("");
  const [roleInput, setRoleInput] = useState("");

  const fetchAll = useCallback(async () => {
    try {
      const [profileRes, resumeRes, expRes, projRes, eduRes] =
        await Promise.all([
          fetch("/api/profile"),
          fetch("/api/profile/resume"),
          fetch("/api/experience"),
          fetch("/api/projects"),
          fetch("/api/education"),
        ]);

      if (profileRes.ok) setProfile(await profileRes.json());
      if (resumeRes.ok) setResumes(await resumeRes.json());
      if (expRes.ok) setExperiences(await expRes.json());
      if (projRes.ok) setProjectItems(await projRes.json());
      if (eduRes.ok) setEducationItems(await eduRes.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  async function saveProfile() {
    if (!profile) return;
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      if (res.ok) toast.success("Profile saved");
      else toast.error("Failed to save profile");
    } finally {
      setSaving(false);
    }
  }

  async function uploadResume() {
    if (!resumeText.trim()) return;
    setUploading(true);
    try {
      const res = await fetch("/api/profile/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: resumeText,
          name: resumeName || `Resume ${resumes.length + 1}`,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        toast.success(
          `Resume uploaded! Extracted: ${data.extracted.experience} experiences, ${data.extracted.projects} projects, ${data.extracted.education} education, ${data.extracted.skills} skills`
        );
        setResumeText("");
        setResumeName("");
        fetchAll();
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || "Failed to upload resume");
      }
    } finally {
      setUploading(false);
    }
  }

  async function deleteResume(id: string) {
    const res = await fetch(`/api/profile/resume?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast.success("Resume deleted");
      fetchAll();
    } else {
      toast.error("Failed to delete resume");
    }
  }

  async function deleteExperience(id: string) {
    const res = await fetch(`/api/experience?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setExperiences((prev) => prev.filter((e) => e.id !== id));
      toast.success("Experience deleted");
    }
  }

  async function deleteProject(id: string) {
    const res = await fetch(`/api/projects?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setProjectItems((prev) => prev.filter((p) => p.id !== id));
      toast.success("Project deleted");
    }
  }

  async function deleteEducation(id: string) {
    const res = await fetch(`/api/education?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setEducationItems((prev) => prev.filter((e) => e.id !== id));
      toast.success("Education deleted");
    }
  }

  function parseJsonArray(str: string): string[] {
    try {
      return JSON.parse(str || "[]");
    } catch {
      return [];
    }
  }

  function addToArray(
    field: "skills" | "preferredLocations" | "preferredRoles",
    value: string
  ) {
    if (!profile || !value.trim()) return;
    const arr = parseJsonArray(profile[field]);
    if (!arr.includes(value.trim())) {
      arr.push(value.trim());
      setProfile({ ...profile, [field]: JSON.stringify(arr) });
    }
  }

  function removeFromArray(
    field: "skills" | "preferredLocations" | "preferredRoles",
    value: string
  ) {
    if (!profile) return;
    const arr = parseJsonArray(profile[field]).filter((v) => v !== value);
    setProfile({ ...profile, [field]: JSON.stringify(arr) });
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="container mx-auto p-6 max-w-4xl text-center py-20">
        <h2 className="text-xl font-semibold mb-2">Profile not found</h2>
        <p className="text-muted-foreground mb-4">
          Your session may have expired after a database reset. Please sign out and sign back in.
        </p>
        <Button onClick={() => window.location.href = "/auth/signin"}>
          Go to Sign In
        </Button>
      </div>
    );
  }

  const totalItems =
    experiences.length + projectItems.length + educationItems.length;

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
        <GraduationCap className="h-7 w-7" />
        Profile & Experience Pool
      </h1>
      <p className="text-muted-foreground mb-6">
        Upload your resumes to build an experience pool. For each job, we&apos;ll
        pick the best items and generate a tailored 1-page LaTeX resume.
      </p>

      {/* ─── RESUME UPLOAD ─────────────────────────────────────────── */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload Resumes
          </CardTitle>
          <CardDescription>
            Paste resume text below. AI will extract your experience, projects,
            education, and skills into a structured pool. Upload multiple resumes
            to build a comprehensive pool.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3">
            <div className="flex-1">
              <Label>Resume Name</Label>
              <Input
                value={resumeName}
                onChange={(e) => setResumeName(e.target.value)}
                placeholder="e.g. SWE Resume, ML Resume, Full Resume..."
              />
            </div>
          </div>

          <div>
            <Label>Resume Text</Label>
            <Textarea
              rows={10}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your full resume text here. AI will extract experience, projects, education, and skills..."
              className="font-mono text-sm"
            />
          </div>

          <Button
            onClick={uploadResume}
            disabled={uploading || !resumeText.trim()}
            className="w-full"
          >
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Extracting with AI...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-2" />
                Upload & Extract
              </>
            )}
          </Button>

          {/* Uploaded resumes list */}
          {resumes.length > 0 && (
            <div className="space-y-2 pt-2">
              <Label className="text-muted-foreground">
                Uploaded Resumes ({resumes.length})
              </Label>
              {resumes.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between p-3 rounded-lg border bg-muted/30"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <span className="font-medium text-sm">{r.name}</span>
                      <span className="text-xs text-muted-foreground ml-2">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => deleteResume(r.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ─── EXPERIENCE POOL ──────────────────────────────────────── */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Briefcase className="h-5 w-5" />
            Experience Pool
            <Badge variant="secondary" className="ml-2">
              {totalItems} items
            </Badge>
          </CardTitle>
          <CardDescription>
            All your experience, projects, and education extracted from uploaded
            resumes. These are used to generate tailored resumes per job.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Accordion type="multiple" defaultValue={["experience", "projects", "education"]}>
            {/* Experience */}
            <AccordionItem value="experience">
              <AccordionTrigger className="text-base">
                <div className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4" />
                  Work Experience ({experiences.length})
                </div>
              </AccordionTrigger>
              <AccordionContent>
                {experiences.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No experience items yet. Upload a resume to extract them.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {experiences.map((exp) => {
                      const bullets = parseJsonArray(exp.bullets);
                      return (
                        <div
                          key={exp.id}
                          className="p-4 rounded-lg border bg-card"
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="font-semibold">
                                {exp.role}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                {exp.company}
                                {exp.location && ` · ${exp.location}`}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {exp.startDate}
                                {exp.endDate && ` — ${exp.endDate}`}
                              </div>
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              onClick={() => deleteExperience(exp.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                          {bullets.length > 0 && (
                            <ul className="mt-2 space-y-1 text-sm">
                              {bullets.map((b, i) => (
                                <li
                                  key={i}
                                  className="flex items-start gap-2"
                                >
                                  <span className="text-muted-foreground mt-1.5 text-[8px]">
                                    ●
                                  </span>
                                  <span>{b}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>

            {/* Projects */}
            <AccordionItem value="projects">
              <AccordionTrigger className="text-base">
                <div className="flex items-center gap-2">
                  <FolderGit2 className="h-4 w-4" />
                  Projects ({projectItems.length})
                </div>
              </AccordionTrigger>
              <AccordionContent>
                {projectItems.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No projects yet. Upload a resume to extract them.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {projectItems.map((proj) => {
                      const bullets = parseJsonArray(proj.bullets);
                      const techStack = parseJsonArray(proj.techStack);
                      return (
                        <div
                          key={proj.id}
                          className="p-4 rounded-lg border bg-card"
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="font-semibold flex items-center gap-2">
                                {proj.name}
                                {proj.url && (
                                  <a
                                    href={proj.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-xs text-blue-600 underline"
                                  >
                                    Link
                                  </a>
                                )}
                              </div>
                              {proj.description && (
                                <div className="text-sm text-muted-foreground">
                                  {proj.description}
                                </div>
                              )}
                              {techStack.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {techStack.map((t) => (
                                    <Badge
                                      key={t}
                                      variant="outline"
                                      className="text-xs"
                                    >
                                      {t}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              onClick={() => deleteProject(proj.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                          {bullets.length > 0 && (
                            <ul className="mt-2 space-y-1 text-sm">
                              {bullets.map((b, i) => (
                                <li
                                  key={i}
                                  className="flex items-start gap-2"
                                >
                                  <span className="text-muted-foreground mt-1.5 text-[8px]">
                                    ●
                                  </span>
                                  <span>{b}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>

            {/* Education */}
            <AccordionItem value="education">
              <AccordionTrigger className="text-base">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4" />
                  Education ({educationItems.length})
                </div>
              </AccordionTrigger>
              <AccordionContent>
                {educationItems.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No education items yet. Upload a resume to extract them.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {educationItems.map((edu) => {
                      const highlights = parseJsonArray(edu.highlights);
                      return (
                        <div
                          key={edu.id}
                          className="p-4 rounded-lg border bg-card"
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="font-semibold">
                                {edu.school}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                {edu.degree}
                                {edu.field && ` in ${edu.field}`}
                                {edu.gpa && ` · GPA: ${edu.gpa}`}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {edu.startDate}
                                {edu.endDate && ` — ${edu.endDate}`}
                              </div>
                              {highlights.length > 0 && (
                                <ul className="mt-1 text-sm">
                                  {highlights.map((h, i) => (
                                    <li
                                      key={i}
                                      className="text-muted-foreground text-xs"
                                    >
                                      {h}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              onClick={() => deleteEducation(edu.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>
      </Card>

      {/* ─── STUDENT PROFILE ─────────────────────────────────────── */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Education & Work Authorization</CardTitle>
          <CardDescription>
            Personalizes job ranking, sponsorship analysis, and application
            answers.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>School</Label>
              <Input
                value={profile.school}
                onChange={(e) =>
                  setProfile({ ...profile, school: e.target.value })
                }
                placeholder="University of..."
              />
            </div>
            <div className="space-y-2">
              <Label>Graduation Date</Label>
              <Input
                type="date"
                value={profile.graduationDate?.split("T")[0] || ""}
                onChange={(e) =>
                  setProfile({ ...profile, graduationDate: e.target.value })
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Degree Level</Label>
              <Select
                value={profile.degreeLevel}
                onValueChange={(v) =>
                  setProfile({ ...profile, degreeLevel: v })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BS">BS / Bachelor&apos;s</SelectItem>
                  <SelectItem value="MS">MS / Master&apos;s</SelectItem>
                  <SelectItem value="PhD">PhD</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Work Authorization</Label>
              <Select
                value={profile.workAuthStatus}
                onValueChange={(v) =>
                  setProfile({ ...profile, workAuthStatus: v })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="F-1 CPT">F-1 CPT</SelectItem>
                  <SelectItem value="F-1 OPT">F-1 OPT</SelectItem>
                  <SelectItem value="F-1 STEM OPT">F-1 STEM OPT</SelectItem>
                  <SelectItem value="H-1B">H-1B</SelectItem>
                  <SelectItem value="Green Card">Green Card</SelectItem>
                  <SelectItem value="US Citizen">US Citizen</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Sponsorship Needed?</Label>
              <Select
                value={profile.sponsorshipRequired}
                onValueChange={(v) =>
                  setProfile({ ...profile, sponsorshipRequired: v })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Yes">Yes</SelectItem>
                  <SelectItem value="No">No</SelectItem>
                  <SelectItem value="Maybe">Maybe</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Seeking</Label>
              <Select
                value={profile.seekingType}
                onValueChange={(v) =>
                  setProfile({ ...profile, seekingType: v })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="internship">Internship</SelectItem>
                  <SelectItem value="full_time">Full-Time</SelectItem>
                  <SelectItem value="both">Both</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Work Auth End Date</Label>
              <Input
                type="date"
                value={profile.workAuthEnd?.split("T")[0] || ""}
                onChange={(e) =>
                  setProfile({ ...profile, workAuthEnd: e.target.value })
                }
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Skills */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Skills & Preferences</CardTitle>
          <CardDescription>
            Used for job fit scoring and keyword matching. Skills are
            auto-extracted from uploaded resumes.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Skills</Label>
            <div className="flex gap-2">
              <Input
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                placeholder="Add skill..."
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addToArray("skills", skillInput);
                    setSkillInput("");
                  }
                }}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  addToArray("skills", skillInput);
                  setSkillInput("");
                }}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {parseJsonArray(profile.skills).map((s) => (
                <Badge
                  key={s}
                  variant="secondary"
                  className="cursor-pointer"
                  onClick={() => removeFromArray("skills", s)}
                >
                  {s} <X className="h-3 w-3 ml-1" />
                </Badge>
              ))}
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label>Preferred Locations</Label>
            <div className="flex gap-2">
              <Input
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
                placeholder="Add location..."
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addToArray("preferredLocations", locationInput);
                    setLocationInput("");
                  }
                }}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  addToArray("preferredLocations", locationInput);
                  setLocationInput("");
                }}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {parseJsonArray(profile.preferredLocations).map((l) => (
                <Badge
                  key={l}
                  variant="secondary"
                  className="cursor-pointer"
                  onClick={() => removeFromArray("preferredLocations", l)}
                >
                  {l} <X className="h-3 w-3 ml-1" />
                </Badge>
              ))}
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label>Preferred Roles</Label>
            <div className="flex gap-2">
              <Input
                value={roleInput}
                onChange={(e) => setRoleInput(e.target.value)}
                placeholder="Add role..."
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addToArray("preferredRoles", roleInput);
                    setRoleInput("");
                  }
                }}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  addToArray("preferredRoles", roleInput);
                  setRoleInput("");
                }}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {parseJsonArray(profile.preferredRoles).map((r) => (
                <Badge
                  key={r}
                  variant="secondary"
                  className="cursor-pointer"
                  onClick={() => removeFromArray("preferredRoles", r)}
                >
                  {r} <X className="h-3 w-3 ml-1" />
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Highlights */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Profile Highlights</CardTitle>
          <CardDescription>
            Key selling points used in outreach messages and application answers.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            rows={6}
            value={profile.highlights}
            onChange={(e) =>
              setProfile({ ...profile, highlights: e.target.value })
            }
            placeholder="E.g., 3+ years building full-stack apps with React & Node.js..."
          />
        </CardContent>
      </Card>

      <Button onClick={saveProfile} disabled={saving} className="w-full">
        {saving ? (
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        ) : (
          <Save className="h-4 w-4 mr-2" />
        )}
        Save Profile
      </Button>
    </div>
  );
}
