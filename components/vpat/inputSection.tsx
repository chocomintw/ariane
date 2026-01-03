/** eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, FileText, Sparkles, XCircle } from "lucide-react";

export default function InputSection({
  applicantValue,
  setApplicantValue,
  chatlogValue,
  setChatlogValue,
  applicantError,
  chatlogError,
  onProcess,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
}: any) {
  return (
    <Card className="border-muted/40 shadow-nova bg-card/40 backdrop-blur-md sticky top-8">
      <CardHeader className="pb-4">
        <CardTitle className="text-xs font-black uppercase tracking-[0.2em] text-primary flex items-center gap-2">
          <Sparkles className="w-4 h-4" /> Processor Config
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-3">
          <Label className="text-[10px] font-black uppercase tracking-widest flex items-center gap-2 opacity-60">
            <Users className="w-3 h-3" /> Target Applicants
          </Label>
          <div className="relative group">
            <Input
              placeholder="Separated by commas..."
              value={applicantValue}
              onChange={(e) => setApplicantValue(e.target.value)}
              className="bg-background/50 border-muted/60 focus:ring-offset-0 focus:ring-1 focus:ring-primary transition-all pr-10"
            />
            {applicantValue && (
              <button
                onClick={() => setApplicantValue("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 opacity-30 hover:opacity-100 transition-opacity"
              >
                <XCircle className="w-4 h-4" />
              </button>
            )}
          </div>
          {applicantError && (
            <p className="text-[10px] text-red-500 font-bold italic">
              {applicantError}
            </p>
          )}
        </div>

        <div className="space-y-3">
          <Label className="text-[10px] font-black uppercase tracking-widest flex items-center gap-2 opacity-60">
            <FileText className="w-3 h-3" /> Source Chatlog
          </Label>
          <textarea
            value={chatlogValue}
            onChange={(e) => setChatlogValue(e.target.value)}
            className="w-full h-80 p-4 rounded-xl border border-muted/60 bg-background/50 font-mono text-[11px] focus:ring-1 focus:ring-primary focus:outline-none transition-all resize-none"
            placeholder="[00:00:00] Log data..."
          />
          {chatlogError && (
            <p className="text-[10px] text-red-500 font-bold italic">
              {chatlogError}
            </p>
          )}
        </div>

        <Button
          onClick={onProcess}
          className="w-full h-12 rounded-xl font-bold uppercase tracking-widest bg-primary hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-primary/20"
        >
          Generate Synchronized Logs
        </Button>
      </CardContent>
    </Card>
  );
}
