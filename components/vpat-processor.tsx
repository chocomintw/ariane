"use client";

import React, { useState, useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Zap, ClipboardList } from "lucide-react";

import { removeApplicants } from "@/lib/vpat/processingLogic";
import InputSection from "./vpat/inputSection";
import OutputSection from "./vpat/outputSection";
import StatsCard from "./vpat/statsCard";

const emptySubscribe = () => () => {};

const VpatProcessor: React.FC = () => {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const [applicantValue, setApplicantValue] = useState<string>("");
  const [chatlogValue, setChatlogValue] = useState<string>("");
  const [applicantError, setApplicantError] = useState<string | null>(null);
  const [chatlogError, setChatlogError] = useState<string | null>(null);

  const { results, error: processingError } = useMemo(() => {
    if (!chatlogValue.trim() || !applicantValue.trim()) {
      return { results: {}, error: null };
    }
    try {
      const processed = removeApplicants(chatlogValue, applicantValue);
      return { results: processed, error: null };
    } catch (e: unknown) {
      console.error("Processing Error:", e);
      return { results: {}, error: "Critical processing error." };
    }
  }, [chatlogValue, applicantValue]);

  const handleProcess = () => {
    setApplicantError(
      !applicantValue.trim() ? "Applicant name(s) required." : null,
    );
    setChatlogError(!chatlogValue.trim() ? "Chatlog cannot be empty." : null);
    return !!applicantValue.trim() && !!chatlogValue.trim();
  };

  if (!isClient) return null;

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-4xl md:text-5xl font-black tracking-tighter bg-gradient-to-r from-blue-600 to-indigo-400 bg-clip-text text-transparent dark:from-blue-400 dark:to-purple-400">
            VPAT Multi-Processor
          </h1>
          <p className="text-muted-foreground text-sm max-w-lg mx-auto">
            Comma-separated names generate individual output sessions with full
            temporal sorting.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <InputSection
              applicantValue={applicantValue}
              setApplicantValue={setApplicantValue}
              chatlogValue={chatlogValue}
              setChatlogValue={setChatlogValue}
              applicantError={applicantError}
              chatlogError={chatlogError}
              processingError={processingError}
              onProcess={handleProcess}
            />
          </div>
          <div className="lg:col-span-7 space-y-6">
            <OutputSection
              results={results}
              processingError={processingError}
            />
            <StatsCard
              chatlogValue={chatlogValue}
              results={results}
              processingError={processingError}
            />
            <div className="p-4 rounded-xl border border-blue-500/10 bg-blue-500/5 text-[11px] text-blue-500 flex gap-3">
              <ClipboardList className="w-4 h-4 shrink-0" />
              <p>
                Separate output boxes allow you to copy individual session logs
                for different candidates simultaneously.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VpatProcessor;
