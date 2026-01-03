"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Copy, Check, User, Terminal, Hash } from "lucide-react";

interface OutputSectionProps {
  results: Record<string, string>;
  processingError: string | null;
}

export default function OutputSection({
  results,
  processingError,
}: OutputSectionProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (name: string, content: string) => {
    if (!content) return;
    navigator.clipboard.writeText(content);
    setCopiedKey(name);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const names = Object.keys(results);

  if (processingError) {
    return (
      <Card className="border-destructive/50 bg-destructive/5 animate-in fade-in slide-in-from-top-2">
        <CardContent className="p-4 flex items-center gap-3 text-destructive font-mono text-xs">
          <Terminal className="w-4 h-4" /> {processingError}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6">
      {names.map((name) => {
        const lineCount = results[name]
          .split("\n")
          .filter((l) => l.trim()).length;
        const isCopied = copiedKey === name;

        return (
          <div
            key={name}
            className="group relative transition-all duration-300 hover:-translate-y-1"
          >
            <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl blur opacity-10 group-hover:opacity-25 transition duration-500" />
            <Card className="relative border-muted/40 shadow-2xl bg-card/80 backdrop-blur-xl overflow-hidden rounded-xl">
              {/* Terminal Style Header */}
              <div className="flex items-center justify-between px-4 py-2 bg-muted/30 border-b border-muted/40">
                <div className="flex items-center gap-3">
                  <div className="flex gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-500/50" />
                    <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/50" />
                    <div className="w-2.5 h-2.5 rounded-full bg-green-500/50" />
                  </div>
                  <div className="h-4 w-px bg-muted-foreground/20 mx-1" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                    <User className="w-3 h-3" /> {name}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-[9px] font-mono opacity-50 flex items-center gap-1">
                    <Hash className="w-2.5 h-2.5" /> {lineCount} lines
                  </span>
                  <Button
                    variant={isCopied ? "default" : "secondary"}
                    size="sm"
                    onClick={() => handleCopy(name, results[name])}
                    className={`h-7 px-3 text-[10px] font-bold transition-all duration-300 ${isCopied ? "bg-green-600 hover:bg-green-600" : ""}`}
                  >
                    {isCopied ? (
                      <Check className="w-3 h-3 mr-1" />
                    ) : (
                      <Copy className="w-3 h-3 mr-1" />
                    )}
                    {isCopied ? "Copied!" : "Copy"}
                  </Button>
                </div>
              </div>

              <CardContent className="p-0">
                <textarea
                  readOnly
                  value={results[name] || "No matches found for this name."}
                  spellCheck={false}
                  className="w-full h-56 p-4 font-mono text-[11px] leading-relaxed bg-black/5 dark:bg-black/20 resize-none focus:outline-none scrollbar-thin scrollbar-thumb-muted"
                />
              </CardContent>
            </Card>
          </div>
        );
      })}

      {names.length === 0 && (
        <div className="h-64 border-2 border-dashed border-muted/40 rounded-3xl flex flex-col items-center justify-center text-muted-foreground transition-opacity">
          <div className="relative mb-4">
            <div className="absolute -inset-4 bg-primary/10 rounded-full blur-xl animate-pulse" />
            <Terminal className="w-10 h-10 relative" />
          </div>
          <p className="text-xs font-bold uppercase tracking-widest opacity-40">
            Awaiting Log Configuration
          </p>
        </div>
      )}
    </div>
  );
}
