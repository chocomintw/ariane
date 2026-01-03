"use client";

import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Activity, Trash2, CheckCircle2, ChevronRight } from "lucide-react";

interface StatsCardProps {
  chatlogValue: string;
  results: Record<string, string>;
  processingError: string | null;
}

export default function StatsCard({
  chatlogValue,
  results,
  processingError,
}: StatsCardProps) {
  const stats = useMemo(() => {
    if (!chatlogValue || processingError)
      return { initial: 0, final: 0, removed: 0, efficiency: 0 };

    const initial = chatlogValue.split("\n").filter((l) => l.trim()).length;
    const final = Object.values(results).reduce(
      (acc, log) => acc + log.split("\n").filter((l) => l.trim()).length,
      0,
    );
    const removed = initial - final;
    const efficiency = initial > 0 ? Math.round((removed / initial) * 100) : 0;

    return { initial, final, removed, efficiency };
  }, [chatlogValue, results, processingError]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <StatWidget
        label="Input"
        value={stats.initial}
        subtext="Total Lines"
        icon={<Activity className="w-4 h-4" />}
        theme="blue"
      />
      <StatWidget
        label="Removed"
        value={stats.removed}
        subtext={`${stats.efficiency}% cleaned`}
        icon={<Trash2 className="w-4 h-4" />}
        theme="red"
      />
      <StatWidget
        label="Result"
        value={stats.final}
        subtext="Synchronized"
        icon={<CheckCircle2 className="w-4 h-4" />}
        theme="green"
      />
    </div>
  );
}

function StatWidget({
  label,
  value,
  subtext,
  icon,
  theme,
}: {
  label: string;
  value: number;
  subtext: string;
  icon: React.ReactNode;
  theme: "blue" | "red" | "green";
}) {
  const themes = {
    blue: "text-blue-500 bg-blue-500/10 border-blue-500/20",
    red: "text-red-500 bg-red-500/10 border-red-500/20",
    green: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
  };

  return (
    <Card className="p-4 border-muted/40 bg-card/50 backdrop-blur-sm relative overflow-hidden group">
      <div
        className={`absolute top-0 right-0 p-2 opacity-10 group-hover:scale-110 transition-transform`}
      >
        {icon}
      </div>
      <p className="text-[10px] font-black uppercase tracking-tighter opacity-50">
        {label}
      </p>
      <div className="flex items-baseline gap-2 mt-1">
        <span className="text-2xl font-black tabular-nums tracking-tighter">
          {value}
        </span>
        <ChevronRight className="w-3 h-3 opacity-20" />
      </div>
      <div
        className={`mt-2 inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-tight ${themes[theme]}`}
      >
        {subtext}
      </div>
    </Card>
  );
}
