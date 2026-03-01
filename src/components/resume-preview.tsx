"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Copy, Download, Eye, Code, ExternalLink } from "lucide-react";
import type { ResumeData } from "@/lib/latex-resume";

interface Props {
  latexSource: string;
  resumeData: ResumeData;
  reasoning?: string;
}

export function ResumePreview({ latexSource, resumeData, reasoning }: Props) {
  const [activeTab, setActiveTab] = useState("preview");

  function downloadTex() {
    const blob = new Blob([latexSource], { type: "text/x-tex" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "resume.tex";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("resume.tex downloaded!");
  }

  function copyLatex() {
    navigator.clipboard.writeText(latexSource);
    toast.success("LaTeX source copied to clipboard!");
  }

  function openInOverleaf() {
    // Overleaf supports creating projects from encoded LaTeX
    const encoded = encodeURIComponent(latexSource);
    window.open(
      `https://www.overleaf.com/docs?snip_uri=data:text/x-tex,${encoded}`,
      "_blank"
    );
  }

  return (
    <div className="space-y-4">
      {/* Action buttons */}
      <div className="flex flex-wrap gap-2">
        <Button onClick={downloadTex} size="sm">
          <Download className="h-4 w-4 mr-2" />
          Download .tex
        </Button>
        <Button onClick={copyLatex} variant="outline" size="sm">
          <Copy className="h-4 w-4 mr-2" />
          Copy LaTeX
        </Button>
        <Button onClick={openInOverleaf} variant="outline" size="sm">
          <ExternalLink className="h-4 w-4 mr-2" />
          Open in Overleaf
        </Button>
      </div>

      {reasoning && (
        <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800 text-sm">
          <span className="font-medium text-blue-700 dark:text-blue-300">
            AI Selection Reasoning:
          </span>{" "}
          <span className="text-blue-600 dark:text-blue-400">{reasoning}</span>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="preview" className="flex items-center gap-2">
            <Eye className="h-4 w-4" />
            Preview
          </TabsTrigger>
          <TabsTrigger value="source" className="flex items-center gap-2">
            <Code className="h-4 w-4" />
            LaTeX Source
          </TabsTrigger>
        </TabsList>

        <TabsContent value="preview">
          <Card className="p-0 overflow-hidden">
            <div className="bg-white text-black">
              <ResumeHTMLPreview data={resumeData} />
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="source">
          <Card className="p-0 overflow-hidden">
            <div className="relative">
              <Button
                size="sm"
                variant="ghost"
                className="absolute top-2 right-2 z-10"
                onClick={copyLatex}
              >
                <Copy className="h-3 w-3 mr-1" />
                Copy
              </Button>
              <pre className="p-4 overflow-auto max-h-[800px] text-xs font-mono bg-zinc-950 text-zinc-300 leading-relaxed">
                {latexSource}
              </pre>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

/**
 * HTML preview that mimics the LaTeX resume output.
 * Styled with CSS to match Jake's Resume template appearance.
 */
function ResumeHTMLPreview({ data }: { data: ResumeData }) {
  return (
    <div
      className="mx-auto font-serif"
      style={{
        maxWidth: "8.5in",
        minHeight: "11in",
        padding: "0.5in 0.5in 0.5in 0.5in",
        fontSize: "10.5pt",
        lineHeight: "1.3",
        fontFamily: "'Times New Roman', 'CMU Serif', Georgia, serif",
      }}
    >
      {/* Header */}
      <div className="text-center mb-1">
        <h1
          className="font-bold tracking-wide"
          style={{
            fontSize: "22pt",
            fontVariant: "small-caps",
            marginBottom: "2px",
          }}
        >
          {data.header.name || "Your Name"}
        </h1>
        <div
          className="text-gray-700"
          style={{ fontSize: "9.5pt" }}
        >
          {[
            data.header.phone,
            data.header.email && (
              <a
                key="email"
                href={`mailto:${data.header.email}`}
                className="text-blue-700 underline"
              >
                {data.header.email}
              </a>
            ),
            data.header.linkedin && (
              <a
                key="li"
                href={
                  data.header.linkedin.startsWith("http")
                    ? data.header.linkedin
                    : `https://${data.header.linkedin}`
                }
                className="text-blue-700 underline"
                target="_blank"
                rel="noreferrer"
              >
                {data.header.linkedin.replace(/^https?:\/\//, "")}
              </a>
            ),
            data.header.github && (
              <a
                key="gh"
                href={
                  data.header.github.startsWith("http")
                    ? data.header.github
                    : `https://${data.header.github}`
                }
                className="text-blue-700 underline"
                target="_blank"
                rel="noreferrer"
              >
                {data.header.github.replace(/^https?:\/\//, "")}
              </a>
            ),
          ]
            .filter(Boolean)
            .reduce<React.ReactNode[]>((acc, el, i) => {
              if (i > 0) acc.push(<span key={`sep-${i}`}> | </span>);
              acc.push(el);
              return acc;
            }, [])}
        </div>
      </div>

      {/* Education */}
      {data.education.length > 0 && (
        <section className="mb-1">
          <SectionTitle>Education</SectionTitle>
          {data.education.map((edu, i) => (
            <div key={i} className="mb-1">
              <div className="flex justify-between">
                <span className="font-bold">{edu.school}</span>
                <span style={{ fontSize: "9.5pt" }}>
                  {edu.startDate} -- {edu.endDate}
                </span>
              </div>
              <div className="flex justify-between italic" style={{ fontSize: "9.5pt" }}>
                <span>
                  {edu.degree}
                  {edu.field ? ` in ${edu.field}` : ""}
                  {edu.gpa ? ` | GPA: ${edu.gpa}` : ""}
                </span>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Experience */}
      {data.experience.length > 0 && (
        <section className="mb-1">
          <SectionTitle>Experience</SectionTitle>
          {data.experience.map((exp, i) => (
            <div key={i} className="mb-2">
              <div className="flex justify-between">
                <span className="font-bold">{exp.role}</span>
                <span style={{ fontSize: "9.5pt" }}>
                  {exp.startDate} -- {exp.endDate}
                </span>
              </div>
              <div className="flex justify-between italic" style={{ fontSize: "9.5pt" }}>
                <span>{exp.company}</span>
                <span>{exp.location}</span>
              </div>
              <ul className="list-disc ml-4 mt-0.5" style={{ fontSize: "9.5pt" }}>
                {exp.bullets.map((b, j) => (
                  <li key={j} className="mb-0.5 pl-1">
                    {b}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      {/* Projects */}
      {data.projects.length > 0 && (
        <section className="mb-1">
          <SectionTitle>Projects</SectionTitle>
          {data.projects.map((proj, i) => (
            <div key={i} className="mb-2">
              <div className="flex items-baseline gap-2">
                <span className="font-bold">{proj.name}</span>
                {proj.techStack.length > 0 && (
                  <span className="italic" style={{ fontSize: "9.5pt" }}>
                    | {proj.techStack.join(", ")}
                  </span>
                )}
              </div>
              <ul className="list-disc ml-4 mt-0.5" style={{ fontSize: "9.5pt" }}>
                {proj.bullets.map((b, j) => (
                  <li key={j} className="mb-0.5 pl-1">
                    {b}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      {/* Skills */}
      {data.skills.length > 0 && (
        <section>
          <SectionTitle>Technical Skills</SectionTitle>
          <div style={{ fontSize: "9.5pt" }}>
            <span className="font-bold">Technologies: </span>
            {data.skills.join(", ")}
          </div>
        </section>
      )}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2
      className="font-bold uppercase tracking-wider border-b border-black pb-0.5 mb-1.5"
      style={{
        fontSize: "11pt",
        fontVariant: "small-caps",
      }}
    >
      {children}
    </h2>
  );
}
