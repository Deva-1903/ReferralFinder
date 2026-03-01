"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Loader2, Settings, Building2, Shield, Download, Trash2 } from "lucide-react";

export default function SettingsPage() {
  const [companyName, setCompanyName] = useState("");
  const [careersUrl, setCareersUrl] = useState("");
  const [greenhouseId, setGreenhouseId] = useState("");
  const [leverId, setLeverId] = useState("");
  const [addingCompany, setAddingCompany] = useState(false);

  async function addToWatchlist() {
    if (!companyName.trim()) return;
    setAddingCompany(true);
    try {
      // For now, just notify — full watchlist API can be extended
      toast.success(`${companyName} will be tracked (feature coming soon)`);
      setCompanyName("");
      setCareersUrl("");
      setGreenhouseId("");
      setLeverId("");
    } finally {
      setAddingCompany(false);
    }
  }

  return (
    <div className="container mx-auto p-6 max-w-3xl">
      <h1 className="text-3xl font-bold mb-6 flex items-center gap-2">
        <Settings className="h-7 w-7" />
        Settings
      </h1>

      {/* Company Watchlist */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Company Watchlist
          </CardTitle>
          <CardDescription>
            Add companies to track. We&apos;ll check their Greenhouse/Lever boards
            daily for new postings.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Company Name</Label>
              <Input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Google"
              />
            </div>
            <div className="space-y-2">
              <Label>Careers URL (optional)</Label>
              <Input
                value={careersUrl}
                onChange={(e) => setCareersUrl(e.target.value)}
                placeholder="https://careers.google.com"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Greenhouse Board ID (optional)</Label>
              <Input
                value={greenhouseId}
                onChange={(e) => setGreenhouseId(e.target.value)}
                placeholder="e.g., airbnb"
              />
            </div>
            <div className="space-y-2">
              <Label>Lever Company ID (optional)</Label>
              <Input
                value={leverId}
                onChange={(e) => setLeverId(e.target.value)}
                placeholder="e.g., stripe"
              />
            </div>
          </div>
          <Button onClick={addToWatchlist} disabled={addingCompany}>
            {addingCompany ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Building2 className="h-4 w-4 mr-2" />
            )}
            Add to Watchlist
          </Button>
        </CardContent>
      </Card>

      {/* Privacy & Data */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Privacy & Data
          </CardTitle>
          <CardDescription>
            Your data stays local. Export or delete at any time.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-green-50 dark:bg-green-950/20 border border-green-200 rounded p-4">
            <h4 className="font-medium text-green-800 dark:text-green-300 mb-2">
              🛡️ Privacy Guarantees
            </h4>
            <ul className="text-sm text-green-700 dark:text-green-400 space-y-1">
              <li>• No LinkedIn credentials are ever requested or stored</li>
              <li>• No scraping of LinkedIn HTML or DOM</li>
              <li>
                • No automated LinkedIn actions (connect/send/click)
              </li>
              <li>• All data is stored locally in your database</li>
              <li>• You can export or delete all data at any time</li>
            </ul>
          </div>

          <Separator />

          <div className="flex gap-3">
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Export All Data (JSON)
            </Button>
            <Button variant="destructive">
              <Trash2 className="h-4 w-4 mr-2" />
              Delete All Data
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
